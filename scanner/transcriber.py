"""Transcription worker: polls the HQ for uploaded call audio, transcribes
locally with whisper.cpp, and posts the transcript back (the HQ then
digests it with Claude).

Run: python -m scanner.transcriber   (launchd runs it every 10 minutes)
"""
from __future__ import annotations

import json
import os
import pathlib
import subprocess
import sys
import tempfile
import urllib.request

from .config import load_config

WHISPER = "/opt/homebrew/bin/whisper-cli"
FFMPEG = "/opt/homebrew/bin/ffmpeg"
MODEL = os.path.expanduser("~/.cache/whisper-models/ggml-small.bin")


def _req(url: str, token: str, data: dict | None = None):
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode() if data else None,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST" if data else "GET",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode())


def transcribe_file(audio_path: pathlib.Path, workdir: pathlib.Path) -> str:
    wav = workdir / "audio.wav"
    subprocess.run(
        [FFMPEG, "-y", "-i", str(audio_path), "-ar", "16000", "-ac", "1", str(wav)],
        check=True, capture_output=True, timeout=600,
    )
    out = subprocess.run(
        [WHISPER, "-m", MODEL, "-f", str(wav), "-nt", "-np", "-l", "en"],
        check=True, capture_output=True, text=True, timeout=3600,
    )
    return out.stdout.strip()


def main() -> int:
    config = load_config()
    hq = config.get("hq") or {}
    url = (hq.get("url") or "").rstrip("/")
    token = os.environ.get("HQ_SYNC_TOKEN", "")
    if not url or not token:
        print("transcriber: hq.url or HQ_SYNC_TOKEN missing; nothing to do")
        return 0

    queue = _req(f"{url}/api/calls/queue", token)
    pending = queue.get("pending", [])
    if not pending:
        print("transcriber: queue empty")
        return 0

    for item in pending:
        rid, title, audio_url = item["id"], item["title"], item["audioUrl"]
        print(f"transcriber: processing {title!r} ({rid})")
        try:
            with tempfile.TemporaryDirectory() as td:
                workdir = pathlib.Path(td)
                # Download into its own empty dir; never execute, only read.
                ext = pathlib.Path(audio_url.split("?")[0]).suffix or ".bin"
                audio_path = workdir / f"input{ext}"
                with urllib.request.urlopen(audio_url, timeout=300) as resp:
                    audio_path.write_bytes(resp.read())
                text = transcribe_file(audio_path, workdir)
            if not text:
                raise RuntimeError("empty transcript")
            _req(f"{url}/api/calls/queue", token, {"id": rid, "transcript": text})
            print(f"transcriber: done ({len(text)} chars)")
        except Exception as e:
            msg = f"{type(e).__name__}: {e}"
            if isinstance(e, subprocess.CalledProcessError):
                msg += f" — {e.stderr[-300:] if isinstance(e.stderr, str) else ''}"
            print(f"transcriber: FAILED {msg}", file=sys.stderr)
            try:
                _req(f"{url}/api/calls/queue", token, {"id": rid, "error": msg[:400]})
            except Exception:
                pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
