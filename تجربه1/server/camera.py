"""Camera abstraction: auto-detects Pi Camera (picamera2) or falls back to USB webcam (OpenCV)."""
from __future__ import annotations

import os
import threading
import time
from typing import Optional

import cv2
import numpy as np

_USE_PI = os.getenv("USE_PI_CAMERA", "auto").lower()
_CAMERA_INDEX = int(os.getenv("CAMERA_INDEX", "0"))


class CameraBase:
    def read(self) -> Optional[np.ndarray]:
        raise NotImplementedError

    def release(self) -> None:
        pass


class PiCamera(CameraBase):
    def __init__(self) -> None:
        from picamera2 import Picamera2  # type: ignore

        self.cam = Picamera2()
        config = self.cam.create_video_configuration(
            main={"size": (1280, 720), "format": "RGB888"}
        )
        self.cam.configure(config)
        self.cam.start()
        time.sleep(0.5)

    def read(self) -> Optional[np.ndarray]:
        frame = self.cam.capture_array()
        # picamera2 returns RGB; OpenCV uses BGR
        return cv2.cvtColor(frame, cv2.COLOR_RGB2BGR)

    def release(self) -> None:
        try:
            self.cam.stop()
        except Exception:
            pass


class NoCamera(CameraBase):
    """Fallback when no camera is available; the server still runs for /identify-image."""

    def read(self) -> Optional[np.ndarray]:
        return None


class USBCamera(CameraBase):
    def __init__(self, index: int = 0) -> None:
        self.cap = cv2.VideoCapture(index)
        if not self.cap.isOpened():
            raise RuntimeError(f"USB camera index {index} not available")
        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

    def read(self) -> Optional[np.ndarray]:
        ok, frame = self.cap.read()
        if not ok:
            return None
        return frame

    def release(self) -> None:
        try:
            self.cap.release()
        except Exception:
            pass


def _try_pi_camera() -> Optional[CameraBase]:
    try:
        return PiCamera()
    except Exception as exc:
        print(f"[camera] Pi Camera unavailable: {exc}")
        return None


class CameraManager:
    """Thread-safe singleton camera reader with shared latest-frame buffer."""

    _instance: Optional["CameraManager"] = None
    _lock = threading.Lock()

    def __init__(self) -> None:
        self.camera: CameraBase = self._init_camera()
        self._latest: Optional[np.ndarray] = None
        self._frame_lock = threading.Lock()
        self._stop = False
        self._thread = threading.Thread(target=self._capture_loop, daemon=True)
        self._thread.start()

    @classmethod
    def get(cls) -> "CameraManager":
        with cls._lock:
            if cls._instance is None:
                cls._instance = cls()
            return cls._instance

    @classmethod
    def existing(cls) -> Optional["CameraManager"]:
        with cls._lock:
            return cls._instance

    @staticmethod
    def _init_camera() -> CameraBase:
        if _USE_PI == "true":
            cam = _try_pi_camera()
            if cam:
                print("[camera] Using Pi Camera (forced)")
                return cam
            print("[camera] USE_PI_CAMERA=true but Pi Camera unavailable; running without camera")
            return NoCamera()
        if _USE_PI == "auto":
            cam = _try_pi_camera()
            if cam:
                print("[camera] Using Pi Camera (auto)")
                return cam
        try:
            cam = USBCamera(_CAMERA_INDEX)
            print(f"[camera] Using USB camera index={_CAMERA_INDEX}")
            return cam
        except Exception as exc:
            print(f"[camera] No USB camera available ({exc}); server will run without a camera.")
            return NoCamera()

    def _capture_loop(self) -> None:
        while not self._stop:
            frame = self.camera.read()
            if frame is not None:
                with self._frame_lock:
                    self._latest = frame
            else:
                time.sleep(0.05)
            time.sleep(0.03)  # ~30 FPS cap

    def latest_frame(self) -> Optional[np.ndarray]:
        with self._frame_lock:
            return None if self._latest is None else self._latest.copy()

    def jpeg(self, quality: int = 80) -> Optional[bytes]:
        frame = self.latest_frame()
        if frame is None:
            return None
        ok, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
        return buf.tobytes() if ok else None

    def shutdown(self) -> None:
        self._stop = True
        self.camera.release()


def mjpeg_generator(boundary: str = "frame", fps: int = 15):
    """Yield multipart MJPEG frames for HTTP streaming."""
    cam = CameraManager.get()
    interval = 1.0 / max(1, fps)
    while True:
        start = time.time()
        jpeg = cam.jpeg(quality=75)
        if jpeg:
            yield (
                f"--{boundary}\r\n"
                f"Content-Type: image/jpeg\r\n"
                f"Content-Length: {len(jpeg)}\r\n\r\n"
            ).encode() + jpeg + b"\r\n"
        elapsed = time.time() - start
        if elapsed < interval:
            time.sleep(interval - elapsed)
