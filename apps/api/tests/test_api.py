import os
import unittest
from unittest.mock import AsyncMock, Mock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.services.model_serving import get_model_serving


class ApiRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)
        self.model_service = Mock()
        self.model_service.list_cities.return_value = {
            "count": 1,
            "cities": [{"city": "site", "n_stations": 1}],
        }
        self.model_service.forecast_city = AsyncMock(
            return_value={"city": "site", "forecasts": {"t+1h": {"cpcb_aqi": 85}}},
        )
        self.previous_overrides = app.dependency_overrides.copy()
        app.dependency_overrides[get_model_serving] = lambda: self.model_service

    def tearDown(self) -> None:
        app.dependency_overrides = self.previous_overrides

    def test_health_endpoint(self) -> None:
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_frontend_origin_is_allowed_by_cors(self) -> None:
        response = self.client.options(
            "/api/v1/cities",
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "GET",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["access-control-allow-origin"], "http://localhost:3000")

    @patch.dict(os.environ, {"AQI_MODEL_URL": "http://model.test/predict"})
    @patch("app.routes.forecasts.request_json", new_callable=AsyncMock)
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
    @patch("app.routes.forecasts.request_json", new_callable=AsyncMock)
    def test_forecast_rejects_invalid_model_response(self, request_json: AsyncMock) -> None:
        request_json.return_value = {"predictions": []}

        response = self.client.post(
            "/api/v1/forecasts/aqi",
            json={"city": "Delhi"},
        )

        self.assertEqual(response.status_code, 502)

    @patch.dict(os.environ, {"AQI_ANALYTICS_URL": "http://analytics.test"})
    @patch("app.routes.analytics.request_json", new_callable=AsyncMock)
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

    def test_model_routes_list_cities_and_forward_live_setting(self) -> None:
        cities_response = self.client.get("/api/v1/cities")
        forecast_response = self.client.get("/api/v1/forecast/site?use_live=false")

        self.assertEqual(cities_response.status_code, 200)
        self.assertEqual(cities_response.json()["cities"][0]["city"], "site")
        self.assertEqual(forecast_response.status_code, 200)
        self.model_service.forecast_city.assert_awaited_once_with("site", use_live=False)

    def test_model_predict_forwards_sensor_overrides(self) -> None:
        response = self.client.post(
            "/api/v1/predict",
            json={
                "city": "site",
                "current_pm25": 42.0,
                "pm25_24h_mean": 38.0,
                "use_live_open_meteo": False,
            },
        )

        self.assertEqual(response.status_code, 200)
        self.model_service.forecast_city.assert_awaited_once_with(
            "site",
            use_live=False,
            override_pm25=42.0,
            override_24h=38.0,
        )


if __name__ == "__main__":
    unittest.main()
