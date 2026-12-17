import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.analytics import router as analytics_router
from app.routes.forecasts import router as forecasts_router
from app.routes.health import router as health_router
from app.routes.model_serving import router as model_serving_router

app = FastAPI(
    title="Airscope API",
    description="AQI forecasts and air-quality analytics.",
    version="0.1.0",
)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "AIRSCOPE_CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

app.include_router(health_router)
app.include_router(forecasts_router, prefix="/api/v1")
app.include_router(analytics_router, prefix="/api/v1")
app.include_router(model_serving_router, prefix="/api/v1")


@app.get("/", tags=["health"])
async def root() -> dict[str, str]:
    return {"message": "Hello World"}
