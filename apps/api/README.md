# Airscope API

Run the API from this directory with `uv run fastapi dev main.py` (or
`uv run uvicorn main:app --reload`). Interactive OpenAPI docs are available at
`/docs`.

## Configuration

- `AQI_MODEL_URL` is the full URL of a JSON model inference endpoint.
- `AQI_ANALYTICS_URL` is the base URL of the analytics data service. The API
  appends `/overview`, `/trends`, or `/pollutants`.

Both integrations are configured separately so the API can start before those
services are available. An endpoint returns `503` if its service URL is missing
or unreachable, and `502` if the upstream response is invalid.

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
