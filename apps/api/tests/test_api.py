import os
import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from main import app


class ApiRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)

    def test_health_endpoint(self) -> None:
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    @patch.dict(os.environ, {"AQI_MODEL_URL": "http://model.test/predict"})
    @patch("api.routes.forecasts.request_json", new_callable=AsyncMock)
    def test_forecast_forwards_request_to_model(self, request_json: AsyncMock) -> None:
        request_json.return_value = {
            "predictions": [{"timestamp": "2026-01-01T12:00:00Z", "aqi": 85}],
        }

        response = self.client.post(
            "/api/v1/forecasts/aqi",
            json={"city": "Delhi", "horizon_hours": 12},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["city"], "Delhi")
        self.assertEqual(response.json()["predictions"][0]["aqi"], 85)
        self.assertEqual(request_json.await_args.args[:2], ("POST", "http://model.test/predict"))
        self.assertEqual(request_json.await_args.kwargs["json"]["horizon_hours"], 12)

    @patch.dict(os.environ, {}, clear=True)
    def test_forecast_requires_model_configuration(self) -> None:
        response = self.client.post(
            "/api/v1/forecasts/aqi",
            json={"city": "Delhi"},
        )

        self.assertEqual(response.status_code, 503)

    @patch.dict(os.environ, {"AQI_MODEL_URL": "http://model.test/predict"})
    @patch("api.routes.forecasts.request_json", new_callable=AsyncMock)
    def test_forecast_rejects_invalid_model_response(self, request_json: AsyncMock) -> None:
        request_json.return_value = {"predictions": []}

        response = self.client.post(
            "/api/v1/forecasts/aqi",
            json={"city": "Delhi"},
        )

        self.assertEqual(response.status_code, 502)

    @patch.dict(os.environ, {"AQI_ANALYTICS_URL": "http://analytics.test"})
    @patch("api.routes.analytics.request_json", new_callable=AsyncMock)
    def test_analytics_trends_forwards_filters(self, request_json: AsyncMock) -> None:
        request_json.return_value = {
            "city": "Delhi",
            "points": [{"timestamp": "2026-01-01T12:00:00Z", "aqi": 85}],
        }

        response = self.client.get(
            "/api/v1/analytics/trends",
            params={
                "city": "Delhi",
                "start": "2026-01-01T00:00:00Z",
                "end": "2026-01-02T00:00:00Z",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["city"], "Delhi")
        self.assertEqual(request_json.await_args.args[:2], ("GET", "http://analytics.test/trends"))
        self.assertEqual(request_json.await_args.kwargs["params"]["city"], "Delhi")

    def test_analytics_rejects_reversed_date_range(self) -> None:
        response = self.client.get(
            "/api/v1/analytics/overview",
            params={
                "city": "Delhi",
                "start": "2026-01-02T00:00:00Z",
                "end": "2026-01-01T00:00:00Z",
            },
        )

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
