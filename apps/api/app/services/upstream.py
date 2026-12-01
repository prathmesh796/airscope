import os
from typing import Any

import httpx
from fastapi import HTTPException


async def request_json(
    method: str,
    url: str,
    *,
    params: dict[str, str] | None = None,
    json: dict[str, Any] | None = None,
) -> dict[str, Any]:
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.request(method, url, params=params, json=json)
            response.raise_for_status()
    except httpx.TimeoutException as error:
        raise HTTPException(status_code=503, detail="Upstream service timed out") from error
    except httpx.HTTPStatusError as error:
        status_code = 503 if error.response.status_code in {503, 504} else 502
        raise HTTPException(
            status_code=status_code,
            detail=f"Upstream service returned HTTP {error.response.status_code}",
        ) from error
    except httpx.RequestError as error:
        raise HTTPException(status_code=503, detail="Upstream service is unavailable") from error

    try:
        payload = response.json()
    except ValueError as error:
        raise HTTPException(
            status_code=502,
            detail="Upstream service returned invalid JSON",
        ) from error

    if not isinstance(payload, dict):
        raise HTTPException(
            status_code=502,
            detail="Upstream service returned an unexpected response",
        )
    return payload


def configured_url(name: str) -> str:
    url = os.getenv(name)
    if not url:
        raise HTTPException(
            status_code=503,
            detail=f"{name} must be configured to use this endpoint",
        )
    return url.rstrip("/")
