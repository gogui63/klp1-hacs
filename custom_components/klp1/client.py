"""Async client for the dedicated Home Assistant API."""

from urllib.parse import quote

from aiohttp import ClientError, ClientTimeout

from .contract import normalise_origin

MESSAGES = {
    401: "Le jeton Home Assistant a expiré ou a été révoqué.",
    403: "Le partage Home Assistant est suspendu dans KLP1.",
    404: "Cette tâche n’est plus disponible dans le partage.",
    409: "La tâche a changé. Recharge-la avant de réessayer.",
}


class ApiError(Exception):
    """An API error safe to display in Home Assistant."""

    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


class Klp1Client:
    """Read or mutate the tasks granted to Home Assistant."""

    def __init__(self, session, origin: str, token: str):
        self._session = session
        self.origin = normalise_origin(origin)
        self._base = self.origin + "/api/v1/home-assistant"
        self._headers = {"Authorization": f"Bearer {token}"}

    async def _request(self, method, path, *, params=None, payload=None, key=None):
        headers = self._headers if key is None else {**self._headers, "Idempotency-Key": key}
        try:
            async with self._session.request(
                method, self._base + path, params=params, json=payload, headers=headers,
                timeout=ClientTimeout(total=12), allow_redirects=False,
            ) as response:
                if response.status >= 300:
                    message = MESSAGES.get(response.status, "KLP1 est indisponible.")
                    if response.status == 422:
                        # Keep backend criteria and validation errors without relaying proxy bodies.
                        message = "KLP1 a refusé la modification."
                        try:
                            detail = (await response.json()).get("message")
                        except (ClientError, ValueError, AttributeError):
                            detail = None
                        if isinstance(detail, str) and 0 < len(detail) <= 300:
                            message = detail
                    raise ApiError(response.status, message)
                return await response.json()
        except (ClientError, TimeoutError, ValueError) as error:
            raise ApiError(503, "Impossible de joindre KLP1.") from error

    async def probe(self):
        """Check reachability and token scope."""
        return await self._request("GET", "/tasks", params={"limit": 1})

    async def tasks(self, state="active"):
        """Fetch all rows from the selected tab, without an unbounded page loop."""
        params = {"state": state, "limit": 200, "offset": 0}
        first = await self._request("GET", "/tasks", params=params)
        items = first["items"].copy()
        while len(items) < first["total"]:
            params["offset"] = len(items)
            page = await self._request("GET", "/tasks", params=params)
            if not page["items"]:
                break
            items.extend(page["items"])
        return {"items": list({item["id"]: item for item in items}.values()), "today": first["today"],
                "can_set_status": bool(first.get("canSetStatus"))}

    async def deadlines(self, start, end):
        """Fetch deadlines in a half-open date interval."""
        data = await self._request("GET", "/deadlines", params={"from": start.isoformat(), "to": end.isoformat()})
        return data["items"]

    async def mutate(self, action, values):
        """Forward a checked dashboard operation."""
        fields = {name: values[name] for name in ("title", "priority", "due", "plannedStart", "duration") if name in values}
        if action == "create":
            if "notes" in values:
                fields["notes"] = values["notes"]
            return await self._request("POST", "/tasks", payload=fields, key=values["key"])
        path = "/tasks/" + quote(values["task_id"], safe="")
        if action == "update":
            if "status" in values:
                fields["status"] = values["status"]
            return await self._request("PATCH", path, payload={**fields, "version": values["version"]})
        return await self._request("POST", path + "/" + action, payload={"version": values["version"]})
