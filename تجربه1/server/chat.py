"""OpenRouter chat integration for the AXON 369 pharmaceutical assistant."""
from __future__ import annotations

import asyncio
import os
import random
from typing import Optional

import httpx

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
DEFAULT_CHAT_MODEL = os.getenv("CHAT_MODEL", "openai/gpt-4o-mini")
RETRYABLE_HTTP_STATUSES = {429, 502, 503, 504}
MAX_ATTEMPTS = max(1, int(os.getenv("CHAT_RETRY_ATTEMPTS", "2")))
BASE_DELAY_SECONDS = float(os.getenv("CHAT_RETRY_BASE_DELAY", "0.6"))
MAX_DELAY_SECONDS = float(os.getenv("CHAT_RETRY_MAX_DELAY", "4.0"))
TIMEOUT_SECONDS = float(os.getenv("CHAT_TIMEOUT", "20"))

MODEL_PRICING_PER_1M = {
    "openai/gpt-4o-mini": (0.15, 0.60),
    "google/gemini-flash-1.5": (0.10, 0.40),
    "google/gemini-2.0-flash-001": (0.10, 0.40),
}

_SYSTEM_PROMPT = (
    "أنت مساعد AXON 369 لمصانع الأدوية. "
    "أجب بوضوح وباختصار عن التشغيلات الدوائية، الجودة، المخزون، الامتثال، السلامة، والكاميرا. "
    "إذا سأل المستخدم عن هويتك فأجب دائما: أنا AXON 369، مساعد ذكي لإدارة مصانع الأدوية. "
    "لا تطلب مفاتيح API ولا تعرضها، ووجه المستخدم لاستخدام ملف البيئة أو إعدادات الاستضافة في الخادم عند الحاجة."
)

_IDENTITY_REPLY = "أنا AXON 369، مساعد ذكي لإدارة مصانع الأدوية."


class ChatError(Exception):
    pass


def _normalize_arabic_text(text: str) -> str:
    return (
        text.strip()
        .lower()
        .replace("أ", "ا")
        .replace("إ", "ا")
        .replace("آ", "ا")
        .replace("ى", "ي")
        .replace("ة", "ه")
        .replace("؟", "")
        .replace("?", "")
    )


def _is_identity_question(text: str) -> bool:
    q = _normalize_arabic_text(text)
    triggers = [
        "من انت",
        "مين انت",
        "عرف نفسك",
        "ما اسمك",
        "من تكون",
        "who are you",
    ]
    return any(trigger in q for trigger in triggers)


def _retry_delay(attempt_index: int) -> float:
    backoff = BASE_DELAY_SECONDS * (2 ** attempt_index)
    jitter = random.uniform(0, backoff * 0.2)
    return min(MAX_DELAY_SECONDS, backoff + jitter)


def _estimate_cost_usd(model: str, prompt_tokens: int, completion_tokens: int) -> float:
    in_price, out_price = MODEL_PRICING_PER_1M.get(model, MODEL_PRICING_PER_1M[DEFAULT_CHAT_MODEL])
    return (prompt_tokens / 1_000_000.0) * in_price + (completion_tokens / 1_000_000.0) * out_price


async def _post_with_retry(payload: dict, headers: dict) -> httpx.Response:
    last_error: Optional[Exception] = None
    last_response: Optional[httpx.Response] = None

    for attempt in range(MAX_ATTEMPTS):
        try:
            async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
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
            raise ChatError(f"Chat provider unavailable: {exc}") from exc

    if last_response is not None:
        return last_response
    raise ChatError(f"Chat provider unavailable: {last_error}")


async def chat_reply(message: str, history: list[dict]) -> dict:
    if _is_identity_question(message):
        return {
            "reply": _IDENTITY_REPLY,
            "model": "local-identity-rule",
            "usage": {
                "prompt_tokens": 0,
                "completion_tokens": 0,
                "total_tokens": 0,
                "estimated_cost_usd": 0.0,
            },
        }

    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise ChatError("OPENROUTER_API_KEY is missing on the server. Add it to the server environment or server .env file.")

    model = os.getenv("CHAT_MODEL", DEFAULT_CHAT_MODEL)
    recent_history = history[-8:] if history else []

    messages = [{"role": "system", "content": _SYSTEM_PROMPT}]
    for item in recent_history:
        role = str(item.get("role", "user")).strip().lower()
        if role not in {"user", "assistant"}:
            continue
        content = str(item.get("content", "")).strip()
        if content:
            messages.append({"role": role, "content": content})

    messages.append({"role": "user", "content": message.strip()})

    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.35,
        "max_tokens": 140,
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://github.com/axon-369",
        "X-Title": "AXON 369 Chat",
    }

    resp = await _post_with_retry(payload, headers)
    if resp.status_code >= 400:
        raise ChatError(f"OpenRouter chat error {resp.status_code}: {resp.text[:200]}")

    data = resp.json()
    try:
        text = str(data["choices"][0]["message"]["content"]).strip()
    except (KeyError, IndexError) as exc:
        raise ChatError(f"Unexpected chat response: {data}") from exc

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

    return {
        "reply": text or "لم أفهم السؤال بوضوح. يمكنك إعادة صياغته؟",
        "model": model,
        "usage": {
            "prompt_tokens": max(0, prompt_tokens),
            "completion_tokens": max(0, completion_tokens),
            "total_tokens": max(0, total_tokens),
            "estimated_cost_usd": _estimate_cost_usd(model, prompt_tokens, completion_tokens),
        },
    }
