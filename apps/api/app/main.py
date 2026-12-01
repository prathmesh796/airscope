from fastapi import FastAPI

from app.routes.analytics import router as analytics_router
from app.routes.forecasts import router as forecasts_router
from app.routes.health import router as health_router

app = FastAPI(
    title="Airscope API",
    description="AQI forecasts and air-quality analytics.",
    version="0.1.0",
)

app.include_router(health_router)
app.include_router(forecasts_router, prefix="/api/v1")
app.include_router(analytics_router, prefix="/api/v1")


@app.get("/", tags=["health"])
async def root() -> dict[str, str]:
    return {"message": "Hello World"}
