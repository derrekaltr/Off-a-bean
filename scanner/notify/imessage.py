"""Send alerts via Messages.app (iMessage) using AppleScript.

Targets: a named group chat (partners) and/or a direct phone number.
Group sends must use the `chat id` form on modern macOS; we look the chat up
by its display name first and fall back to a participant send for numbers.
"""
from __future__ import annotations

import subprocess

_GROUP_SCRIPT = '''
on run {chatName, msg}
    tell application "Messages"
        set targetChat to missing value
        repeat with c in chats
            try
                if (name of c) is chatName then
                    set targetChat to c
                    exit repeat
                end if
            end try
        end repeat
        if targetChat is missing value then error "chat not found: " & chatName
        send msg to targetChat
    end tell
end run
'''

_DIRECT_SCRIPT = '''
on run {phoneNumber, msg}
    tell application "Messages"
        set svc to 1st account whose service type = iMessage
        set buddy to participant phoneNumber of svc
        send msg to buddy
    end tell
end run
'''


def _osascript(script: str, *args: str) -> tuple[bool, str]:
    proc = subprocess.run(
        ["osascript", "-e", script, *args],
        capture_output=True, text=True, timeout=30,
    )
    return proc.returncode == 0, (proc.stderr or proc.stdout).strip()


def send_to_group(chat_name: str, message: str) -> tuple[bool, str]:
    return _osascript(_GROUP_SCRIPT, chat_name, message)


def send_direct(phone: str, message: str) -> tuple[bool, str]:
    return _osascript(_DIRECT_SCRIPT, phone, message)


def send_all(config: dict, message: str) -> list[str]:
    """Send to every configured target. Returns a list of error strings."""
    notify = config.get("notify") or {}
    errors = []
    if not notify.get("enabled", True):
        return errors
    group = (notify.get("group_chat_name") or "").strip()
    direct = (notify.get("direct_number") or "").strip()
    if group:
        ok, err = send_to_group(group, message)
        if not ok:
            errors.append(f"group '{group}': {err}")
    if direct:
        ok, err = send_direct(direct, message)
        if not ok:
            errors.append(f"direct {direct}: {err}")
    if not group and not direct:
        errors.append("no notify targets configured (set notify.group_chat_name / direct_number)")
    return errors


def format_listing_message(listing, advice: dict | None = None) -> str:
    parts = [
        "☕ New spot for Off a Bean!",
        f"{listing.title or listing.address} ({listing.neighborhood.title()})",
        f"{listing.sqft_display} · {listing.price_display}",
    ]
    monthly = listing.monthly_estimate()
    if monthly:
        parts.append(f"≈ ${monthly:,.0f}/mo base rent")
    if advice and advice.get("note"):
        verdict = advice.get("verdict", "")
        v = f" [{verdict.upper()}]" if verdict else ""
        parts.append(f"Advisor{v}: {advice['note']}")
        if advice.get("offer_range"):
            parts.append(f"Suggested offer: {advice['offer_range']}")
    parts.append(listing.url)
    return "\n".join(parts)
