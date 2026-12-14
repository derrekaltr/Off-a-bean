"""Extraction worker: polls the HQ for uploaded call audio AND Brain
documents, extracts content locally, and posts it back (the HQ then runs
Claude on it).

Local extraction per type (nothing leaves this Mac for extraction):
- audio/video -> ffmpeg + whisper.cpp
- pdf        -> pdftotext (poppler)
- doc/docx/rtf/txt/md -> textutil (macOS) / plain read
- xlsx/csv   -> openpyxl / csv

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


AUDIO_EXT = {".m4a", ".mp3", ".wav", ".aac", ".ogg", ".mp4", ".flac"}


def extract_document(path: pathlib.Path, workdir: pathlib.Path) -> str:
    """Extract text from a downloaded file based on its extension."""
    ext = path.suffix.lower()
    if ext in AUDIO_EXT:
        return transcribe_file(path, workdir)
    if ext == ".pdf":
        out = workdir / "out.txt"
        subprocess.run(["/opt/homebrew/bin/pdftotext", "-layout", str(path),
                        str(out)], check=True, capture_output=True, timeout=300)
        return out.read_text(errors="replace").strip()
    if ext in (".doc", ".docx", ".rtf"):
        out = workdir / "out.txt"
        subprocess.run(["/usr/bin/textutil", "-convert", "txt", str(path),
                        "-output", str(out)], check=True, capture_output=True,
                       timeout=300)
        return out.read_text(errors="replace").strip()
    if ext in (".txt", ".md"):
        return path.read_text(errors="replace").strip()
    if ext == ".csv":
        import csv
        rows = []
        with open(path, newline="", errors="replace") as f:
            for row in csv.reader(f):
                rows.append("\t".join(row))
        return "\n".join(rows[:2000])
    if ext in (".xlsx", ".xls"):
        import openpyxl
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
        lines = []
        for ws in wb.worksheets:
            lines.append(f"## Sheet: {ws.title}")
            for i, row in enumerate(ws.iter_rows(values_only=True)):
                if i > 500:
                    lines.append("... (truncated)")
                    break
                lines.append("\t".join("" if c is None else str(c) for c in row))
        return "\n".join(lines)
    raise RuntimeError(f"unsupported file type: {ext}")


def _download(url: str, workdir: pathlib.Path) -> pathlib.Path:
    """Download into its own empty dir; never execute, only read."""
    ext = pathlib.Path(url.split("?")[0]).suffix or ".bin"
    path = workdir / f"input{ext}"
    with urllib.request.urlopen(url, timeout=300) as resp:
        path.write_bytes(resp.read())
    return path


def _work_queue(url: str, token: str, queue_path: str, url_field: str,
                result_field: str):
    queue = _req(f"{url}{queue_path}", token)
    pending = queue.get("pending", [])
    if not pending:
        print(f"{queue_path}: empty")
        return
    for item in pending:
        rid, title = item["id"], item["title"]
        print(f"{queue_path}: processing {title!r} ({rid})")
        try:
            with tempfile.TemporaryDirectory() as td:
                workdir = pathlib.Path(td)
                path = _download(item[url_field], workdir)
                text = extract_document(path, workdir)
            if not text:
                raise RuntimeError("empty extraction")
            _req(f"{url}{queue_path}", token, {"id": rid, result_field: text})
            print(f"{queue_path}: done ({len(text)} chars)")
        except Exception as e:
            msg = f"{type(e).__name__}: {e}"
            if isinstance(e, subprocess.CalledProcessError):
                msg += f" — {e.stderr[-300:] if isinstance(e.stderr, str) else ''}"
            print(f"{queue_path}: FAILED {msg}", file=sys.stderr)
            try:
                _req(f"{url}{queue_path}", token, {"id": rid, "error": msg[:400]})
            except Exception:
                pass


def main() -> int:
    config = load_config()
    hq = config.get("hq") or {}
    url = (hq.get("url") or "").rstrip("/")
    token = os.environ.get("HQ_SYNC_TOKEN", "")
    if not url or not token:
        print("transcriber: hq.url or HQ_SYNC_TOKEN missing; nothing to do")
        return 0
    _work_queue(url, token, "/api/calls/queue", "audioUrl", "transcript")
    _work_queue(url, token, "/api/brain/queue", "fileUrl", "text")
    # LoopNet alert emails ride the same 10-minute cadence.
    try:
        from . import loopnet_mail
        print(loopnet_mail.process())
    except Exception as e:
        print(f"loopnet mail: FAILED {e}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
