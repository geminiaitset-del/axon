"""OpenRouter vision integration for AXON 369 pharmaceutical camera inspection."""
from __future__ import annotations

import asyncio
import base64
import json
import os
import random
import re
from typing import Optional

import httpx

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
DEFAULT_MODEL = "google/gemini-flash-1.5"
DEFAULT_FALLBACK_MODELS = [
    "google/gemini-2.0-flash-001",
    "openai/gpt-4o-mini",
]
RETRYABLE_HTTP_STATUSES = {429, 502, 503, 504}
MAX_ATTEMPTS = max(1, int(os.getenv("VISION_RETRY_ATTEMPTS", "2")))
BASE_DELAY_SECONDS = float(os.getenv("VISION_RETRY_BASE_DELAY", "0.6"))
MAX_DELAY_SECONDS = float(os.getenv("VISION_RETRY_MAX_DELAY", "4.0"))
INITIAL_TIMEOUT_SECONDS = float(os.getenv("VISION_INITIAL_TIMEOUT", "14"))
RETRY_TIMEOUT_SECONDS = float(os.getenv("VISION_RETRY_TIMEOUT", "20"))

# Approximate USD pricing per 1M tokens: input, output.
MODEL_PRICING_PER_1M = {
    "google/gemini-flash-1.5": (0.10, 0.40),
    "google/gemini-2.0-flash-001": (0.10, 0.40),
    "openai/gpt-4o-mini": (0.15, 0.60),
}

_SYSTEM_PROMPT = (
    "أنت مساعد رؤية حاسوبية لنظام AXON 369 المتخصص في مصانع الأدوية. "
    "ستحصل على صورة من كاميرا المصنع وعليك التعرف على المنتج الدوائي أو العبوة أو المادة الأبرز فيها. "
    "أعد JSON صالحا فقط وبدون أي شرح إضافي بالصيغة التالية:\n"
    '{"name": "اسم العنصر الدوائي بالعربية أو الإنجليزية", '
    '"description": "وصف قصير من جملة واحدة مناسب لضبط الجودة الدوائية", '
    '"confidence": رقم بين 0 و 1}'
)

_USER_PROMPT = "ما العنصر الدوائي أو العبوة الرئيسية في هذه الصورة؟ أجب بصيغة JSON فقط."


class VisionError(Exception):
    pass


def _estimate_cost_usd(model: str, prompt_tokens: int, completion_tokens: int) -> float:
    in_price, out_price = MODEL_PRICING_PER_1M.get(model, MODEL_PRICING_PER_1M[DEFAULT_MODEL])
    return (prompt_tokens / 1_000_000.0) * in_price + (completion_tokens / 1_000_000.0) * out_price


def _is_model_not_found_error(error_text: str) -> bool:
    lowered = error_text.lower()
    return "no endpoints found" in lowered or "\"code\":404" in lowered


def _candidate_models(primary: str) -> list[str]:
    configured = [m.strip() for m in os.getenv("VISION_FALLBACK_MODELS", "").split(",") if m.strip()]
    all_models = [primary, *configured, *DEFAULT_FALLBACK_MODELS]
    unique: list[str] = []
    for model in all_models:
        if model not in unique:
            unique.append(model)
    return unique


def _extract_json(text: str) -> dict:
    """Extract the first JSON object from a model response."""
    text = text.strip()
    fence = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fence:
        text = fence.group(1)
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        text = match.group(0)
    return json.loads(text)


def _retry_delay(attempt_index: int) -> float:
    backoff = BASE_DELAY_SECONDS * (2 ** attempt_index)
    jitter = random.uniform(0, backoff * 0.2)
    return min(MAX_DELAY_SECONDS, backoff + jitter)


async def _post_openrouter_with_retry(payload: dict, headers: dict) -> httpx.Response:
    last_response: Optional[httpx.Response] = None
    last_error: Optional[Exception] = None

    for attempt in range(MAX_ATTEMPTS):
        timeout = INITIAL_TIMEOUT_SECONDS if attempt == 0 else RETRY_TIMEOUT_SECONDS
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(OPENROUTER_URL, json=payload, headers=headers)
            last_response = resp

            if resp.status_code < 400:
                return resp

            if resp.status_code in RETRYABLE_HTTP_STATUSES and attempt < MAX_ATTEMPTS - 1:
                await asyncio.sleep(_retry_delay(attempt))
                continue
            return resp
        except (httpx.TimeoutException, httpx.NetworkError, httpx.TransportError) as exc:
            last_error = exc
            if attempt < MAX_ATTEMPTS - 1:
                await asyncio.sleep(_retry_delay(attempt))
                continue
            raise VisionError(f"OpenRouter unavailable: {exc}") from exc

    if last_response is not None:
        return last_response
    raise VisionError(f"OpenRouter unavailable: {last_error}")


async def identify_object(image_bytes: bytes) -> dict:
    """Send a JPEG image to OpenRouter and return name, description, confidence, model, and usage."""
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise VisionError("OPENROUTER_API_KEY is missing on the server. Add it to the server environment or server .env file.")

    b64 = base64.b64encode(image_bytes).decode("ascii")
    data_url = f"data:image/jpeg;base64,{b64}"

    primary_model = os.getenv("VISION_MODEL", DEFAULT_MODEL)
    last_error: Optional[str] = None

    for model in _candidate_models(primary_model):
        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": _SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": _USER_PROMPT},
                        {"type": "image_url", "image_url": {"url": data_url}},
                    ],
                },
            ],
            "temperature": 0.2,
            "max_tokens": 120,
        }

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "https://github.com/axon-369",
            "X-Title": "AXON 369",
        }

        resp = await _post_openrouter_with_retry(payload, headers)
        if resp.status_code >= 400:
            err = f"OpenRouter error {resp.status_code}: {resp.text[:200]}"
            last_error = err
            if resp.status_code == 404 and _is_model_not_found_error(resp.text):
                continue
            if resp.status_code in RETRYABLE_HTTP_STATUSES:
                continue
            raise VisionError(err)

        data = resp.json()
        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError) as exc:
            raise VisionError(f"Unexpected OpenRouter response: {data}") from exc

        usage = data.get("usage") or {}
        try:
            prompt_tokens = int(usage.get("prompt_tokens") or 0)
        except (TypeError, ValueError):
            prompt_tokens = 0
        try:
            completion_tokens = int(usage.get("completion_tokens") or 0)
        except (TypeError, ValueError):
            completion_tokens = 0
        try:
            total_tokens = int(usage.get("total_tokens") or (prompt_tokens + completion_tokens))
        except (TypeError, ValueError):
            total_tokens = prompt_tokens + completion_tokens

        try:
            parsed = _extract_json(content)
        except json.JSONDecodeError:
            parsed = {"name": content.strip()[:50], "description": "", "confidence": 0.5}

        name = str(parsed.get("name", "")).strip() or "عنصر غير معروف"
        description = str(parsed.get("description", "")).strip()
        try:
            confidence = float(parsed.get("confidence", 0.8))
        except (TypeError, ValueError):
            confidence = 0.8

        return {
            "name": name,
            "description": description,
            "confidence": max(0.0, min(1.0, confidence)),
            "model": model,
            "usage": {
                "prompt_tokens": max(0, prompt_tokens),
                "completion_tokens": max(0, completion_tokens),
                "total_tokens": max(0, total_tokens),
                "estimated_cost_usd": _estimate_cost_usd(model, prompt_tokens, completion_tokens),
            },
        }

    raise VisionError(
        "تعذر الوصول إلى نموذج الرؤية الحالي. راجع OPENROUTER_API_KEY في بيئة الخادم أو غير VISION_MODEL من إعدادات السيرفر."
        + (f" آخر خطأ: {last_error}" if last_error else "")
    )
