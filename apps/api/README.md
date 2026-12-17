# Airscope API

Run the API from this directory with `uv run fastapi dev app/main.py` (or
`uv run uvicorn app.main:app --reload`). Interactive OpenAPI docs are available
at `/docs`.

## Configuration

- `AIRSCOPE_CORS_ORIGINS` is a comma-separated list of frontend origins allowed
  to call the API. It defaults to `http://localhost:3000` and
  `http://127.0.0.1:3000` for local development.
- `AQI_MODEL_URL` is the full URL of a JSON model inference endpoint.
- `AQI_ANALYTICS_URL` is the base URL of the analytics data service. The API
  appends `/overview`, `/trends`, or `/pollutants`.

Both integrations are configured separately so the API can start before those
services are available. An endpoint returns `503` if its service URL is missing
or unreachable, and `502` if the upstream response is invalid.

## Packaged model serving

The trained serving artifacts are packaged in `model_bundle/`. The first
request to one of the model-serving routes loads the feature schema,
calibration data, station seed, and CPU inference models into the API process.
These routes do not require `AQI_MODEL_URL`:

- `GET /api/v1/cities` — list cities in the packaged station registry.
- `GET /api/v1/forecast/{city}?use_live=true` — calibrated multi-horizon PM2.5
  and CPCB AQI forecasts, with optional recent Open-Meteo PM2.5 history.
- `POST /api/v1/predict` — run the same forecast with optional PM2.5 sensor
  overrides, for example `{"city":"site","current_pm25":42}`.
- `GET /healthz` — liveness and model-loading status.

The registry currently contains five `DS...` entries and a generic `site`
group, not named Indian cities. Forecast requests must use names returned by
`GET /api/v1/cities`; the registry should be regenerated with correct city
metadata before clients can request cities such as Delhi.

## Routes

- `GET /health` — API liveness check.
- `POST /api/v1/forecasts/aqi` — send a city, optional coordinates, forecast
  horizon (1–168 hours), and optional AQI history to the configured model.
- `GET /api/v1/analytics/overview?city=Delhi&start=...&end=...`
- `GET /api/v1/analytics/trends?city=Delhi&start=...&end=...`
- `GET /api/v1/analytics/pollutants?city=Delhi&start=...&end=...`

The model endpoint accepts the forecast request JSON and returns
`{"predictions":[{"timestamp":"2026-01-01T12:00:00Z","aqi":85.0}]}`.
Analytics endpoints forward `city`, `start`, and `end` query parameters and
expect the response shapes documented by their OpenAPI response schemas.
