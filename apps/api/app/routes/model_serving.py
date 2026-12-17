from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.schemas import LiveOverrideRequest
from app.services.model_serving import ModelServingService, get_model_serving

router = APIRouter(tags=["model forecasts"])


@router.get("/cities")
def list_cities(
    service: Annotated[ModelServingService, Depends(get_model_serving)],
) -> dict[str, object]:
    return service.list_cities()


@router.get("/forecast/{city}")
async def forecast_city(
    city: str,
    service: Annotated[ModelServingService, Depends(get_model_serving)],
    use_live: bool = Query(
        default=True,
        description="Use recent Open-Meteo PM2.5 history when city coordinates are available.",
    ),
) -> dict[str, object]:
    return await service.forecast_city(city, use_live=use_live)


@router.post("/predict")
async def predict_city(
    request: LiveOverrideRequest,
    service: Annotated[ModelServingService, Depends(get_model_serving)],
) -> dict[str, object]:
    return await service.forecast_city(
        request.city,
        use_live=request.use_live_open_meteo,
        override_pm25=request.current_pm25,
        override_24h=request.pm25_24h_mean,
    )
