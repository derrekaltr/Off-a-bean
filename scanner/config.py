"""Config loading."""
from __future__ import annotations

from pathlib import Path

import os

import yaml

ROOT = Path(__file__).resolve().parent.parent


def _load_dotenv():
    """Load ROOT/.env (KEY=value lines) into os.environ, without overriding.

    Used for ANTHROPIC_API_KEY so the advisor works under launchd, where no
    shell profile is sourced.
    """
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, val = line.partition("=")
        os.environ.setdefault(key.strip(), val.strip().strip("'\""))


def _deep_merge(base: dict, override: dict) -> dict:
    out = dict(base)
    for k, v in override.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _deep_merge(out[k], v)
        else:
            out[k] = v
    return out


def load_config(path: str | Path | None = None) -> dict:
    _load_dotenv()
    cfg_path = Path(path) if path else ROOT / "config.yaml"
    with open(cfg_path) as f:
        cfg = yaml.safe_load(f)
    # config.local.yaml (gitignored) overrides config.yaml — put personal
    # values there (phone number, group chat name): the repo is public.
    local = ROOT / "config.local.yaml"
    if local.exists():
        with open(local) as f:
            cfg = _deep_merge(cfg, yaml.safe_load(f) or {})
    cfg["_root"] = str(ROOT)
    return cfg


def resolve_path(cfg: dict, key: str) -> Path:
    p = Path(cfg["paths"][key])
    if not p.is_absolute():
        p = Path(cfg["_root"]) / p
    return p
