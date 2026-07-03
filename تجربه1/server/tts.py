"""Edge-TTS wrapper: synthesizes Arabic text to MP3 bytes."""
from __future__ import annotations

import io
from typing import Optional

import edge_tts

try:
    from gtts import gTTS  # type: ignore
except Exception:  # pragma: no cover - optional dependency
    gTTS = None


class TTSError(Exception):
    pass


# Locked female voice used for all speech output.
LOCKED_VOICE = "ar-SA-ZariyahNeural"


async def _synthesize_edge(text: str, voice: str) -> bytes:
    communicator = edge_tts.Communicate(text=text, voice=voice)

    buf = io.BytesIO()
    async for chunk in communicator.stream():
        if chunk.get("type") == "audio":
            buf.write(chunk["data"])

    data = buf.getvalue()
    if not data:
        raise TTSError("Edge-TTS أرجع بيانات فارغة")
    return data


def _synthesize_gtts(text: str) -> bytes:
    if gTTS is None:
        raise TTSError("gTTS غير مثبت")
    buf = io.BytesIO()
    tts = gTTS(text=text, lang="ar")
    tts.write_to_fp(buf)
    data = buf.getvalue()
    if not data:
        raise TTSError("gTTS أرجع بيانات فارغة")
    return data


async def synthesize(text: str, voice: Optional[str] = None) -> bytes:
    """Return MP3 bytes for the given Arabic text."""
    text = (text or "").strip()
    if not text:
        raise TTSError("النص فارغ")

    _ = voice
    voice = LOCKED_VOICE
    try:
        return await _synthesize_edge(text=text, voice=voice)
    except Exception as edge_exc:
        # Edge endpoint may return 403 periodically; fallback to gTTS if available.
        try:
            return _synthesize_gtts(text=text)
        except Exception as gtts_exc:
            raise TTSError(
                "فشل توليد الصوت عبر Edge-TTS"
                f" ({edge_exc}). وفشل البديل gTTS ({gtts_exc})."
            ) from edge_exc
