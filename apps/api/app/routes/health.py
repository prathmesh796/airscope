from fastapi import APIRouter, Request

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/healthz")
async def model_health(request: Request) -> dict[str, object]:
    service = getattr(request.app.state, "model_serving", None)
    return {
        "status": "ok",
        "models_loaded": service.loaded_horizons if service is not None else [],
        "cities_available": len(service.cities) if service is not None else 0,
    }
