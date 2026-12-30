"""KLP1 for Home Assistant."""

from pathlib import Path

from homeassistant.components import websocket_api
from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import CONF_TOKEN, CONF_URL, Platform
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .client import Klp1Client
from .const import CARD_PATH, CARD_URL, DOMAIN
from .coordinator import DeadlineCoordinator
from .dashboard import list_tasks, mutate_task
from .services import async_register


async def async_setup(hass, config):
    """Register the card resource and authenticated commands once."""
    asset = Path(__file__).parent / "www" / "klp1-card.js"
    await hass.http.async_register_static_paths([StaticPathConfig(CARD_PATH, str(asset), False)])
    websocket_api.async_register_command(hass, list_tasks)
    websocket_api.async_register_command(hass, mutate_task)
    async_register(hass)
    return True


async def async_setup_entry(hass, entry):
    """Set up a calendar and load the bundled dashboard card."""
    client = Klp1Client(async_get_clientsession(hass), entry.data[CONF_URL], entry.data[CONF_TOKEN])
    coordinator = DeadlineCoordinator(hass, entry, client)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, [Platform.CALENDAR])
    add_extra_js_url(hass, CARD_URL)
    return True


async def async_unload_entry(hass, entry):
    """Remove the frontend module when the final account is unloaded."""
    if not await hass.config_entries.async_unload_platforms(entry, [Platform.CALENDAR]):
        return False
    if not any(other.entry_id != entry.entry_id and other.state is ConfigEntryState.LOADED
               for other in hass.config_entries.async_entries(DOMAIN)):
        remove_extra_js_url(hass, CARD_URL)
    return True
