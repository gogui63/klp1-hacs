"""Native read-only calendar with civil-date deadlines."""

from datetime import timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .client import ApiError
from .contract import date_window, visible_deadlines


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([DeadlineCalendar(entry)])


def event(record):
    due, uid, title = record
    return CalendarEvent(uid=uid, summary=title, start=due, end=due + timedelta(days=1))


class DeadlineCalendar(CoordinatorEntity, CalendarEntity):
    """Expose active shared deadlines for calendar automation."""

    _attr_name = "Échéances de l’organisateur"

    def __init__(self, entry):
        super().__init__(entry.runtime_data)
        self._attr_unique_id = entry.entry_id + "_deadlines"

    @property
    def event(self):
        if not self.available:
            return None
        today = dt_util.now().date()
        return next((event(item) for item in self.coordinator.data if item[0] >= today), None)

    async def async_get_events(self, hass, start_date, end_date):
        bounds = date_window(dt_util.as_local(start_date), dt_util.as_local(end_date))
        if bounds is None:
            return []
        try:
            items = await self.coordinator.client.deadlines(*bounds)
        except ApiError as error:
            raise HomeAssistantError(str(error)) from error
        return [event(item) for item in visible_deadlines(items, *bounds)]
