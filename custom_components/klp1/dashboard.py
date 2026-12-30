"""Authenticated Home Assistant dashboard commands."""

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.helpers import entity_registry as er

from .client import ApiError
from .const import DOMAIN
from .contract import entity_access

ERROR_CODES = {
    401: "invalid_auth", 403: "sharing_disabled", 404: "not_found",
    409: "conflict", 422: "invalid_data",
}
ENTITY = vol.All(str, vol.Match(r"^calendar\.[a-z0-9_]+$"))


def get_coordinator(hass, connection, entity_id, *, write=False):
    """Check permissions on the calendar that owns the connection."""
    if not entity_access(
        can_read=connection.user.permissions.check_entity(entity_id, POLICY_READ),
        is_admin=connection.user.is_admin, write=write,
    ):
        return None
    registered = er.async_get(hass).async_get(entity_id)
    if not registered or registered.platform != DOMAIN or registered.disabled_by is not None:
        return None
    entry_id = registered.config_entry_id
    entry = hass.config_entries.async_get_entry(entry_id) if entry_id else None
    return getattr(entry, "runtime_data", None)


@websocket_api.websocket_command({
    vol.Required("type"): DOMAIN + "/tasks",
    vol.Required("entity"): ENTITY,
    vol.Optional("state", default="active"): vol.In(("active", "done")),
})
@websocket_api.async_response
async def list_tasks(hass, connection, msg):
    coordinator = get_coordinator(hass, connection, msg["entity"])
    if coordinator is None:
        connection.send_error(msg["id"], "unauthorized", "Accès au calendrier refusé.")
        return
    try:
        data = await coordinator.client.tasks(msg["state"])
    except ApiError as error:
        connection.send_error(msg["id"], ERROR_CODES.get(error.status, "unavailable"), str(error))
        return
    connection.send_result(msg["id"], {**data, "can_write": connection.user.is_admin, "url": coordinator.client.origin})


@websocket_api.websocket_command({
    vol.Required("type"): DOMAIN + "/mutate",
    vol.Required("entity"): ENTITY,
    vol.Required("action"): vol.In(("create", "update", "complete", "reopen")),
    vol.Optional("task_id"): vol.All(str, vol.Length(min=1, max=512)),
    vol.Optional("version"): vol.All(int, vol.Range(min=1)),
    vol.Optional("title"): vol.All(str, vol.Length(min=1, max=160)),
    vol.Optional("priority"): vol.In(("Haute", "Normale", "Basse")),
    vol.Optional("status"): vol.In(("À faire", "En cours", "En attente", "Terminé")),
    vol.Optional("due"): vol.Any(None, vol.Match(r"^\d{4}-\d{2}-\d{2}$")),
    vol.Optional("key"): vol.All(str, vol.Length(min=1, max=128)),
})
@websocket_api.async_response
async def mutate_task(hass, connection, msg):
    coordinator = get_coordinator(hass, connection, msg["entity"], write=True)
    if coordinator is None:
        connection.send_error(msg["id"], "unauthorized", "Écriture réservée aux administrateurs Home Assistant.")
        return
    action = msg["action"]
    required = ("title", "key") if action == "create" else ("task_id", "version")
    if any(field not in msg for field in required):
        connection.send_error(msg["id"], "invalid_data", "Informations de la tâche manquantes.")
        return
    try:
        result = await coordinator.client.mutate(action, msg)
    except ApiError as error:
        connection.send_error(msg["id"], ERROR_CODES.get(error.status, "unavailable"), str(error))
        return
    connection.send_result(msg["id"], result)
    await coordinator.async_request_refresh()
