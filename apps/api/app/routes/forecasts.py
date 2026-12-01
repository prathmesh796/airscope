from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.schemas import ForecastRequest, ForecastResponse, ModelForecastResponse
from app.services.upstream import configured_url, request_json

router = APIRouter(prefix="/forecasts", tags=["forecasts"])


@router.post("/aqi", response_model=ForecastResponse)
async def forecast_aqi(request: ForecastRequest) -> ForecastResponse:
    model_url = configured_url("AQI_MODEL_URL")
    response: dict[str, Any] = await request_json(
        "POST",
        model_url,
        json=request.model_dump(mode="json"),
    )
    try:
        model_response = ModelForecastResponse.model_validate(response)
    except ValidationError as error:
        raise HTTPException(
            status_code=502,
            detail="AQI model returned a response that does not match the forecast contract",
        ) from error

    return ForecastResponse(
        city=request.city,
        horizon_hours=request.horizon_hours,
        predictions=model_response.predictions,
        generated_at=datetime.now(UTC),
    )
