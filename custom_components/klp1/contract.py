"""Shared rules for the KLP1 integration."""

from datetime import date, datetime, time, timedelta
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


SLOT_STEP = timedelta(minutes=15)
FULL_DAY = timedelta(days=1)


def busy_periods(events, tasks):
    """Keep the timed appointments and planned tasks that occupy part of a day.

    All-day events and stays longer than a day (holidays) do not block a slot.
    """
    periods = []
    for item in events:
        if "T" not in item["start"] and " " not in item["start"]:
            continue
        start, end = datetime.fromisoformat(item["start"]), datetime.fromisoformat(item["end"])
        if end - start < FULL_DAY:
            periods.append((start, end))
    for task in tasks:
        if task.get("plannedStart"):
            start = datetime.fromisoformat(task["plannedStart"])
            periods.append((start, start + timedelta(minutes=task["duration"])))
    return periods


def first_free_slot(start, duration, busy):
    """Return the first free quarter-hour step of the day, or start when the day is full."""
    slot = start
    midnight = datetime.combine(start.date() + FULL_DAY, time.min, tzinfo=start.tzinfo)
    while slot + duration <= midnight:
        if all(slot + duration <= begin or end <= slot for begin, end in busy):
            return slot
        slot += SLOT_STEP
    return start
