from datetime import datetime
from typing import Annotated, TypeVar

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ValidationError

from app.schemas import AnalyticsOverview, AnalyticsPollutants, AnalyticsTrends
from app.services.upstream import configured_url, request_json

router = APIRouter(prefix="/analytics", tags=["analytics"])
ResponseModel = TypeVar("ResponseModel", bound=BaseModel)


def analytics_params(
    city: Annotated[str, Query(min_length=1, max_length=120)],
    start: datetime,
    end: datetime,
) -> dict[str, str]:
    if start > end:
        raise HTTPException(status_code=422, detail="'start' must be before or equal to 'end'")
    return {"city": city, "start": start.isoformat(), "end": end.isoformat()}


async def fetch_analytics(
    resource: str,
    params: dict[str, str],
    response_model: type[ResponseModel],
) -> ResponseModel:
    base_url = configured_url("AQI_ANALYTICS_URL")
    response = await request_json(
        "GET",
        f"{base_url}/{resource}",
        params=params,
    )
    try:
        return response_model.model_validate(response)
    except ValidationError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Analytics service returned an invalid {resource} response",
        ) from error


@router.get("/overview", response_model=AnalyticsOverview)
async def analytics_overview(
    params: Annotated[dict[str, str], Depends(analytics_params)],
) -> AnalyticsOverview:
    return await fetch_analytics("overview", params, AnalyticsOverview)


@router.get("/trends", response_model=AnalyticsTrends)
async def analytics_trends(
    params: Annotated[dict[str, str], Depends(analytics_params)],
) -> AnalyticsTrends:
    return await fetch_analytics("trends", params, AnalyticsTrends)


@router.get("/pollutants", response_model=AnalyticsPollutants)
async def analytics_pollutants(
    params: Annotated[dict[str, str], Depends(analytics_params)],
) -> AnalyticsPollutants:
    return await fetch_analytics("pollutants", params, AnalyticsPollutants)
