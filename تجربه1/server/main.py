"""AXON 369 FastAPI server - camera, vision, chat and speech API."""
from __future__ import annotations

import asyncio
import json
import os
import time
import threading
import uuid
from contextlib import asynccontextmanager
from typing import Dict

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, Field

load_dotenv(override=True)

from camera import CameraManager, mjpeg_generator  # noqa: E402
from chat import chat_reply, ChatError  # noqa: E402
from tts import synthesize, TTSError  # noqa: E402
from vision import identify_object, VisionError  # noqa: E402

# In-memory audio cache: {id: (mp3_bytes, created_at)}
_AUDIO_CACHE: Dict[str, tuple[bytes, float]] = {}
_AUDIO_TTL = 600  # seconds
_USAGE_PATH = os.path.join(os.path.dirname(__file__), "usage_stats.json")
_USAGE_LOCK = threading.Lock()
_USAGE_TOTALS = {
    "requests": 0,
    "prompt_tokens": 0,
    "completion_tokens": 0,
    "total_tokens": 0,
    "estimated_cost_usd": 0.0,
    "updated_at": 0.0,
}


async def _pack_audio_async(spoken: str) -> tuple[str, str | None]:
    try:
        mp3 = await synthesize(spoken)
    except TTSError as exc:
        return "", str(exc)

    audio_id = uuid.uuid4().hex
    _AUDIO_CACHE[audio_id] = (mp3, time.time())
    _gc_audio()
    return f"/audio/{audio_id}", None


def _normalize_vision_error(err: str) -> str:
    e = err.lower()
    if any(x in e for x in ["429", "502", "503", "504", "unavailable", "timeout", "aborted"]):
        return "خدمة الرؤية مشغولة مؤقتًا. تتم إعادة المحاولة تلقائيًا، أعد المحاولة بعد ثوانٍ."
    if any(x in e for x in ["401", "403", "invalid api key", "unauthorized"]):
        return "مفتاح AXON 369 API غير صالح أو منتهي الصلاحية. تحقق من الإعدادات."
    if any(x in e for x in ["404", "no endpoints found"]):
        return "نموذج الرؤية غير متاح حاليًا. تم تجربة نماذج بديلة، حاول لاحقًا."
    if "لم يُحدَّد مفتاح" in err:
        return err
    return "حدث خطأ في خدمة الرؤية. حاول مرة أخرى."


def _normalize_chat_error(err: str) -> str:
    e = err.lower()
    if any(x in e for x in ["429", "502", "503", "504", "unavailable", "timeout", "aborted"]):
        return "خدمة المحادثة مشغولة مؤقتًا. أعد المحاولة بعد ثوانٍ."
    if any(x in e for x in ["401", "403", "invalid api key", "unauthorized"]):
        return "مفتاح AXON 369 API غير صالح أو منتهي الصلاحية. تحقق من الإعدادات."
    if "لم يُحدَّد مفتاح" in err:
        return err
    return "حدث خطأ في خدمة المحادثة. حاول مرة أخرى."


# Correct Arabic API messages. These definitions intentionally override the
# legacy encoded strings above without changing any route behavior.
def _normalize_vision_error(err: str) -> str:
    e = err.lower()
    if any(x in e for x in ["429", "502", "503", "504", "unavailable", "timeout", "aborted"]):
        return "خدمة الرؤية مشغولة مؤقتا. تتم إعادة المحاولة تلقائيا، أعد المحاولة بعد ثوان."
    if any(x in e for x in ["401", "403", "invalid api key", "unauthorized"]):
        return "مفتاح AXON 369 API غير صالح أو منتهي الصلاحية. تحقق من الإعدادات."
    if any(x in e for x in ["404", "no endpoints found"]):
        return "نموذج الرؤية غير متاح حاليا. تمت تجربة نماذج بديلة، حاول لاحقا."
    if "لم يحدد مفتاح" in err:
        return err
    return "حدث خطأ في خدمة الرؤية. حاول مرة أخرى."


def _normalize_chat_error(err: str) -> str:
    e = err.lower()
    if any(x in e for x in ["429", "502", "503", "504", "unavailable", "timeout", "aborted"]):
        return "خدمة المحادثة مشغولة مؤقتا. أعد المحاولة بعد ثوان."
    if any(x in e for x in ["401", "403", "invalid api key", "unauthorized"]):
        return "مفتاح AXON 369 API غير صالح أو منتهي الصلاحية. تحقق من الإعدادات."
    if "لم يحدد مفتاح" in err:
        return err
    return "حدث خطأ في خدمة المحادثة. حاول مرة أخرى."


class ChatTurn(BaseModel):
    role: str = Field(default="user")
    content: str = Field(default="")


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    history: list[ChatTurn] = Field(default_factory=list)
    session_id: str | None = None


class SpeakRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=300)


def _gc_audio() -> None:
    now = time.time()
    expired = [k for k, (_, t) in _AUDIO_CACHE.items() if now - t > _AUDIO_TTL]
    for k in expired:
        _AUDIO_CACHE.pop(k, None)


def _load_usage_totals() -> None:
    if not os.path.exists(_USAGE_PATH):
        return
    try:
        with open(_USAGE_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, dict):
            with _USAGE_LOCK:
                _USAGE_TOTALS.update({
                    "requests": int(data.get("requests", 0)),
                    "prompt_tokens": int(data.get("prompt_tokens", 0)),
                    "completion_tokens": int(data.get("completion_tokens", 0)),
                    "total_tokens": int(data.get("total_tokens", 0)),
                    "estimated_cost_usd": float(data.get("estimated_cost_usd", 0.0)),
                    "updated_at": float(data.get("updated_at", 0.0)),
                })
    except Exception:
        pass


def _save_usage_totals() -> None:
    with _USAGE_LOCK:
        snapshot = dict(_USAGE_TOTALS)
    try:
        with open(_USAGE_PATH, "w", encoding="utf-8") as f:
            json.dump(snapshot, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def _record_usage(result: dict) -> None:
    usage = result.get("usage") or {}
    prompt_tokens = int(usage.get("prompt_tokens") or 0)
    completion_tokens = int(usage.get("completion_tokens") or 0)
    total_tokens = int(usage.get("total_tokens") or (prompt_tokens + completion_tokens))
    estimated_cost = float(usage.get("estimated_cost_usd") or 0.0)

    with _USAGE_LOCK:
        _USAGE_TOTALS["requests"] += 1
        _USAGE_TOTALS["prompt_tokens"] += max(0, prompt_tokens)
        _USAGE_TOTALS["completion_tokens"] += max(0, completion_tokens)
        _USAGE_TOTALS["total_tokens"] += max(0, total_tokens)
        _USAGE_TOTALS["estimated_cost_usd"] += max(0.0, estimated_cost)
        _USAGE_TOTALS["updated_at"] = time.time()

    _save_usage_totals()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Do not eager-init camera to avoid locking device when browser local camera is used.
    _load_usage_totals()
    yield
    try:
        cam = CameraManager.existing()
        if cam is not None:
            cam.shutdown()
    except Exception:
        pass


app = FastAPI(title="AXON 369 API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "name": "AXON 369 API",
        "version": "1.0.0",
        "endpoints": [
            "/health",
            "/stream",
            "/capture",
            "/identify",
            "/identify-image",
            "/chat",
            "/speak",
            "/audio/{id}",
            "/usage",
            "/ws",
        ],
    }


@app.get("/health")
async def health():
    cam = CameraManager.existing()
    has_frame = bool(cam and cam.latest_frame() is not None)
    has_key = bool(os.getenv("OPENROUTER_API_KEY"))
    return {
        "ok": True,
        "camera": has_frame,
        "openrouter_key": has_key,
        "model": "server-managed",
        "voice": os.getenv("TTS_VOICE", "ar-SA-ZariyahNeural"),
    }


@app.get("/usage")
async def usage_totals():
    with _USAGE_LOCK:
        return dict(_USAGE_TOTALS)


@app.get("/stream")
async def stream():
    boundary = "mixframe"
    return StreamingResponse(
        mjpeg_generator(boundary=boundary, fps=15),
        media_type=f"multipart/x-mixed-replace; boundary={boundary}",
    )


@app.get("/capture")
async def capture():
    jpeg = CameraManager.get().jpeg(quality=90)
    if not jpeg:
        raise HTTPException(503, "الكاميرا غير جاهزة")
    return Response(content=jpeg, media_type="image/jpeg")


@app.post("/identify")
async def identify():
    cam = CameraManager.get()
    jpeg = cam.jpeg(quality=85)
    if not jpeg:
        raise HTTPException(503, "الكاميرا غير جاهزة")

    try:
        result = await identify_object(jpeg)
    except VisionError as exc:
        raise HTTPException(502, _normalize_vision_error(str(exc)))

    _record_usage(result)

    spoken = result["name"]

    audio_url, tts_error = await _pack_audio_async(spoken)

    return {
        **result,
        "spoken_text": spoken,
        "audio_url": audio_url,
        "tts_error": tts_error,
        "timestamp": time.time(),
    }


@app.get("/audio/{audio_id}")
async def get_audio(audio_id: str):
    entry = _AUDIO_CACHE.get(audio_id)
    if not entry:
        raise HTTPException(404, "الصوت غير موجود أو انتهت صلاحيته")
    mp3, _ = entry
    return Response(content=mp3, media_type="audio/mpeg")


@app.post("/identify-image")
async def identify_image(image: UploadFile = File(...)):
    """Identify an uploaded image (used by browser-local camera mode)."""
    data = await image.read()
    if not data:
        raise HTTPException(400, "ملف فارغ")
    try:
        result = await identify_object(data)
    except VisionError as exc:
        raise HTTPException(502, _normalize_vision_error(str(exc)))

    _record_usage(result)

    spoken = result["name"]

    audio_url, tts_error = await _pack_audio_async(spoken)

    return {
        **result,
        "spoken_text": spoken,
        "audio_url": audio_url,
        "tts_error": tts_error,
        "timestamp": time.time(),
    }


@app.post("/chat")
async def chat(body: ChatRequest):
    message = body.message.strip()
    if not message:
        raise HTTPException(400, "الرسالة فارغة")

    history_items = [
        {"role": item.role, "content": item.content}
        for item in body.history
        if item.content.strip()
    ]

    session_id = (body.session_id or "").strip() or uuid.uuid4().hex

    try:
        result = await chat_reply(message=message, history=history_items)
    except ChatError as exc:
        raise HTTPException(502, _normalize_chat_error(str(exc)))

    _record_usage(result)

    spoken = result["reply"]
    audio_url, tts_error = await _pack_audio_async(spoken)

    return {
        **result,
        "spoken_text": spoken,
        "audio_url": audio_url,
        "tts_error": tts_error,
        "session_id": session_id,
        "timestamp": time.time(),
    }


@app.post("/speak")
async def speak(body: SpeakRequest):
    spoken = body.text.strip()
    if not spoken:
        raise HTTPException(400, "النص فارغ")

    audio_url, tts_error = await _pack_audio_async(spoken)
    return {
        "spoken_text": spoken,
        "audio_url": audio_url,
        "tts_error": tts_error,
        "timestamp": time.time(),
    }


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    """Live channel: client sends 'identify' → server pushes result asynchronously."""
    await ws.accept()
    try:
        while True:
            msg = await ws.receive_json()
            action = msg.get("action")
            if action == "ping":
                await ws.send_json({"type": "pong", "t": time.time()})
            elif action == "identify":
                await ws.send_json({"type": "identify:start"})
                try:
                    cam = CameraManager.get()
                    jpeg = cam.jpeg(quality=85)
                    if not jpeg:
                        await ws.send_json({"type": "error", "message": "الكاميرا غير جاهزة"})
                        continue
                    result = await identify_object(jpeg)
                    _record_usage(result)
                    spoken = result["name"]
                    audio_url, tts_error = await _pack_audio_async(spoken)
                    await ws.send_json({
                        "type": "identify:result",
                        **result,
                        "spoken_text": spoken,
                        "audio_url": audio_url,
                        "tts_error": tts_error,
                        "timestamp": time.time(),
                    })
                except (VisionError, TTSError) as exc:
                    if isinstance(exc, VisionError):
                        await ws.send_json({"type": "error", "message": _normalize_vision_error(str(exc))})
                    else:
                        await ws.send_json({"type": "error", "message": str(exc)})
            else:
                await ws.send_json({"type": "error", "message": "إجراء غير معروف"})
    except WebSocketDisconnect:
        return
    except Exception as exc:
        try:
            await ws.send_json({"type": "error", "message": str(exc)})
        except Exception:
            pass


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
        reload=False,
    )
