from datetime import datetime

from pydantic import BaseModel, Field


class HistoricalReading(BaseModel):
    timestamp: datetime
    aqi: float = Field(ge=0, le=500)


class ForecastRequest(BaseModel):
    city: str = Field(min_length=1, max_length=120)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    horizon_hours: int = Field(default=24, ge=1, le=168)
    history: list[HistoricalReading] = Field(default_factory=list)


class ForecastPoint(BaseModel):
    timestamp: datetime
    aqi: float = Field(ge=0, le=500)


class ModelForecastResponse(BaseModel):
    predictions: list[ForecastPoint] = Field(min_length=1)


class ForecastResponse(BaseModel):
    city: str
    horizon_hours: int
    predictions: list[ForecastPoint]
    generated_at: datetime


class LiveOverrideRequest(BaseModel):
    city: str = Field(min_length=1, max_length=120)
    current_pm25: float | None = Field(default=None, ge=0.0, le=1500.0)
    pm25_24h_mean: float | None = Field(default=None, ge=0.0, le=1500.0)
    use_live_open_meteo: bool = True


class AnalyticsOverview(BaseModel):
    city: str
    start: datetime
    end: datetime
    observation_count: int = Field(ge=0)
    average_aqi: float | None = Field(default=None, ge=0, le=500)
    minimum_aqi: float | None = Field(default=None, ge=0, le=500)
    maximum_aqi: float | None = Field(default=None, ge=0, le=500)


class TrendPoint(BaseModel):
    timestamp: datetime
    aqi: float = Field(ge=0, le=500)


class AnalyticsTrends(BaseModel):
    city: str
    points: list[TrendPoint]


class PollutantAverage(BaseModel):
    name: str
    average: float = Field(ge=0)
    unit: str


class AnalyticsPollutants(BaseModel):
    city: str
    pollutants: list[PollutantAverage]
