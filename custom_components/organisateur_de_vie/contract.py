"""Shared rules for the Organisateur de vie integration."""

from datetime import date, time, timedelta
from urllib.parse import urlsplit


def normalise_origin(value: str) -> str:
    """Accept an HTTPS origin or the local V1 loopback."""
    parsed = urlsplit(value.strip())
    port = parsed.port
    if (
        not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
        or parsed.path not in ("", "/")
        or parsed.query
        or parsed.fragment
        or any(char.isspace() for char in parsed.netloc)
        or parsed.scheme not in ("http", "https")
        or (parsed.scheme == "http" and parsed.hostname not in ("localhost", "127.0.0.1"))
    ):
        raise ValueError("Invalid origin")
    host = parsed.hostname
    if ":" in host:
        host = f"[{host}]"
    default_port = 443 if parsed.scheme == "https" else 80
    return f"{parsed.scheme}://{host}" + (f":{port}" if port and port != default_port else "")


def date_window(start, end):
    """Expand a half-open local time interval to civil dates."""
    if end.timestamp() <= start.timestamp():
        return None
    to = end.date() + (timedelta(days=1) if end.time() != time.min else timedelta())
    return start.date(), to


def visible_deadlines(items, start, end):
    """Map all-day deadlines, preserving their date and unique identity."""
    records = []
    for item in items:
        due = date.fromisoformat(item["due"])
        if start <= due < end:
            records.append((due, item["id"], item["title"]))
    return sorted(records)


def entity_access(*, can_read: bool, is_admin: bool, write: bool) -> bool:
    """Restrict mutations to administrators who can read the entity."""
    return can_read and (not write or is_admin)
