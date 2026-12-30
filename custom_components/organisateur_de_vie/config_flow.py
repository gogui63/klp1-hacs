"""Configure the integration and replace revoked credentials."""

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.const import CONF_TOKEN, CONF_URL
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import TextSelector, TextSelectorConfig, TextSelectorType

from .client import ApiError, OrganisateurClient
from .const import DOMAIN
from .contract import normalise_origin

TOKEN = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))


class OrganisateurConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Configure one account per server URL."""

    VERSION = 1

    async def _validate(self, data):
        data = {CONF_URL: normalise_origin(data[CONF_URL]), CONF_TOKEN: data[CONF_TOKEN].strip()}
        await OrganisateurClient(async_get_clientsession(self.hass), data[CONF_URL], data[CONF_TOKEN]).probe()
        return data

    async def _run(self, step, user_input, schema, entry=None):
        errors = {}
        if user_input is not None:
            try:
                data = await self._validate(user_input)
            except ValueError:
                errors[CONF_URL] = "invalid_url"
            except ApiError as error:
                errors["base"] = {401: "invalid_auth", 403: "sharing_disabled"}.get(error.status, "cannot_connect")
            else:
                await self.async_set_unique_id(data[CONF_URL])
                if entry:
                    self._abort_if_unique_id_mismatch()
                    return self.async_update_reload_and_abort(entry, data=data)
                self._abort_if_unique_id_configured()
                return self.async_create_entry(title="Organisateur de vie", data=data)
        return self.async_show_form(step_id=step, data_schema=schema, errors=errors)

    async def async_step_user(self, user_input=None):
        return await self._run("user", user_input, vol.Schema({vol.Required(CONF_URL): str, vol.Required(CONF_TOKEN): TOKEN}))

    async def async_step_reauth(self, entry_data):
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, user_input=None):
        entry = self._get_reauth_entry()
        data = None if user_input is None else {**user_input, CONF_URL: entry.data[CONF_URL]}
        return await self._run("reauth_confirm", data, vol.Schema({vol.Required(CONF_TOKEN): TOKEN}), entry)
