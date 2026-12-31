"""Actions for Home Assistant automations."""

from datetime import timedelta
import logging
from uuid import uuid4

import voluptuous as vol

from homeassistant.components.calendar import DOMAIN as CALENDAR_DOMAIN
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError, Unauthorized
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .client import ApiError
from .const import DOMAIN
from .contract import busy_periods, first_free_slot

LOGGER = logging.getLogger(__name__)
CREATE_TASK = "create_task"
KEEP_TIME = "keep_time"
DUE_ONLY = "due_only"
CREATE_TASK_SCHEMA = vol.Schema({
    vol.Required("title"): vol.All(cv.string, vol.Length(min=1, max=160)),
    vol.Required("start"): cv.datetime,
    vol.Optional("duration", default=15): vol.All(vol.Coerce(int), vol.Range(min=5, max=1440)),
    vol.Optional("priority"): vol.In(("Haute", "Normale", "Basse")),
    vol.Optional("busy_calendars", default=[]): cv.entities_domain(CALENDAR_DOMAIN),
    vol.Optional("when_full", default=KEEP_TIME): vol.In((KEEP_TIME, DUE_ONLY)),
    vol.Optional("config_entry_id"): cv.string,
})


def loaded_entry(hass, entry_id):
    """Find the requested account, or the only one."""
    entries = [entry for entry in hass.config_entries.async_entries(DOMAIN)
               if entry.state is ConfigEntryState.LOADED and entry_id in (None, entry.entry_id)]
    if len(entries) != 1:
        raise ServiceValidationError("Aucun compte KLP1 unique n’est disponible. Vérifie l’intégration ou config_entry_id.")
    return entries[0]


async def calendar_events(hass, calendars, start, context):
    """Read the rest of the day in the selected calendars."""
    if not calendars:
        return []
    response = await hass.services.async_call(
        CALENDAR_DOMAIN, "get_events",
        {"entity_id": calendars, "start_date_time": start,
         "end_date_time": dt_util.start_of_local_day(start.date() + timedelta(days=1))},
        blocking=True, return_response=True, context=context,
    )
    missing = [entity for entity in calendars if entity not in response]
    if missing:
        LOGGER.warning("Agendas ignorés dans la recherche de créneau : %s", ", ".join(missing))
    return [item for calendar in response.values() for item in calendar["events"]]


def full_day_note(start, slot):
    """Explain in the task itself what became of the requested time."""
    if slot is None:
        return f"Journée complète : aucun créneau libre à partir de {start:%H:%M}."
    return "Journée complète : l’heure souhaitée a été gardée, même si elle est déjà prise."


async def create_task(call):
    """Create a task on the first free slot from the requested time."""
    hass = call.hass
    if call.context.user_id:
        user = await hass.auth.async_get_user(call.context.user_id)
        if user is None or not user.is_admin:
            raise Unauthorized(context=call.context)
    coordinator = loaded_entry(hass, call.data.get("config_entry_id")).runtime_data
    start = dt_util.as_local(call.data["start"])
    duration = call.data["duration"]
    try:
        async with coordinator.create_task_lock:
            events = await calendar_events(hass, call.data["busy_calendars"], start, call.context)
            tasks = (await coordinator.client.tasks())["items"]
            slot = first_free_slot(start, timedelta(minutes=duration), busy_periods(events, tasks))
            full = slot is None
            if full and call.data.get("when_full") != DUE_ONLY:
                slot = start
            values = {"title": call.data["title"], "due": start.date().isoformat(),
                      "duration": duration, "key": str(uuid4())}
            if slot is not None:
                values["plannedStart"] = slot.isoformat()
            if full:
                values["notes"] = full_day_note(start, slot)
            if "priority" in call.data:
                values["priority"] = call.data["priority"]
            task = await coordinator.client.mutate("create", values)
    except ApiError as error:
        raise HomeAssistantError(str(error)) from error
    await coordinator.async_request_refresh()
    return {"id": task["id"], "title": task["title"], "start": slot.isoformat() if slot else None,
            "moved": not full and slot != start, "full": full}


def async_register(hass):
    """Register the actions once, independently of the accounts."""
    hass.services.async_register(DOMAIN, CREATE_TASK, create_task, schema=CREATE_TASK_SCHEMA,
                                 supports_response=SupportsResponse.OPTIONAL)
