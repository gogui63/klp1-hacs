"""Refresh the current and upcoming deadlines."""

from datetime import date, timedelta

from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

import logging

from .client import ApiError
from .contract import visible_deadlines

LOGGER = logging.getLogger(__name__)


class DeadlineCoordinator(DataUpdateCoordinator):
    """Maintain the event state and notify Home Assistant of changes."""

    def __init__(self, hass, entry, client):
        super().__init__(
            hass, LOGGER, name="Échéances de l’organisateur",
            config_entry=entry, update_interval=timedelta(minutes=1), always_update=False,
        )
        self.client = client

    async def _async_update_data(self):
        today = dt_util.now().date()
        try:
            items = await self.client.deadlines(today, date.max)
        except ApiError as error:
            if error.status == 401:
                raise ConfigEntryAuthFailed(str(error)) from error
            raise UpdateFailed(str(error)) from error
        return visible_deadlines(items, today, date.max)
