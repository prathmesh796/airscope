import json
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
import lightgbm as lgb
import numpy as np
import pandas as pd
import xgboost as xgb
from catboost import CatBoostRegressor
from fastapi import HTTPException, Request

AQI_LABELS = ["Good", "Satisfactory", "Moderate", "Poor", "Very Poor", "Severe"]
AQI_ADVISORIES = {
    "Good": "Minimal impact. Safe for all outdoor activities.",
    "Satisfactory": "Minor breathing discomfort to sensitive people.",
    "Moderate": "Breathing discomfort to people with lung/heart disease, children, and older adults.",
    "Poor": "Breathing discomfort on prolonged exposure; reduce heavy outdoor exertion.",
    "Very Poor": "Respiratory illness on prolonged exposure; avoid outdoor exercise and wear N95 outdoors.",
    "Severe": "Affects healthy people and seriously impacts those with existing diseases; stay indoors with air filtration.",
}
CPCB_CONC_FULL = np.array([0.0, 30.0, 60.0, 90.0, 120.0, 250.0, 500.0], dtype=np.float32)
CPCB_AQI_FULL = np.array([0.0, 50.0, 100.0, 200.0, 300.0, 400.0, 500.0], dtype=np.float32)
XGBOOST_HORIZONS = ("t+1h", "t+3h", "t+6h", "t+12h", "t+24h")
CATBOOST_HORIZONS = ("t+1h", "t+6h", "t+24h")
MODEL_SERVICE_LOCK = threading.Lock()


def pm25_to_aqi(pm25: float) -> int:
    return int(round(float(np.interp(max(pm25, 0.0), CPCB_CONC_FULL, CPCB_AQI_FULL))))


def classify_cpcb(pm25: float, breakpoints: list[float]) -> str:
    index = int(np.digitize(max(pm25, 0.0), bins=np.asarray(breakpoints, dtype=np.float32), right=True))
    return AQI_LABELS[min(max(index, 0), len(AQI_LABELS) - 1)]


def get_imd_season(month: int) -> int:
    if month in (12, 1, 2):
        return 0
    if month in (3, 4, 5):
        return 1
    if month in (6, 7, 8, 9):
        return 2
    return 3


async def fetch_live_pm25_history(latitude: float, longitude: float) -> list[float] | None:
    url = "https://air-quality-api.open-meteo.com/v1/air-quality"
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            response = await client.get(
                url,
                params={
                    "latitude": latitude,
                    "longitude": longitude,
                    "hourly": "pm2_5",
                    "past_days": 7,
                    "forecast_days": 1,
                    "timezone": "GMT",
                },
            )
            response.raise_for_status()
    except httpx.TimeoutException as error:
        raise HTTPException(status_code=503, detail="Open-Meteo air-quality service timed out") from error
    except httpx.HTTPStatusError as error:
        raise HTTPException(
            status_code=503,
            detail=f"Open-Meteo air-quality service returned HTTP {error.response.status_code}",
        ) from error
    except httpx.RequestError as error:
        raise HTTPException(status_code=503, detail="Open-Meteo air-quality service is unavailable") from error

    try:
        hourly = response.json()["hourly"]
        timestamps = hourly["time"]
        values = hourly["pm2_5"]
    except (ValueError, KeyError, TypeError) as error:
        raise HTTPException(status_code=502, detail="Open-Meteo returned an invalid hourly air-quality response") from error
    if not isinstance(timestamps, list) or not isinstance(values, list) or len(timestamps) != len(values):
        raise HTTPException(status_code=502, detail="Open-Meteo returned mismatched hourly air-quality data")

    now = datetime.now(timezone.utc)
    history: list[float] = []
    for timestamp, value in zip(timestamps, values):
        if value is None:
            continue
        try:
            observed_at = datetime.fromisoformat(str(timestamp).replace("Z", "+00:00"))
        except ValueError as error:
            raise HTTPException(status_code=502, detail="Open-Meteo returned an invalid hourly timestamp") from error
        if observed_at.tzinfo is None:
            observed_at = observed_at.replace(tzinfo=timezone.utc)
        if observed_at <= now:
            try:
                concentration = float(value)
            except (TypeError, ValueError) as error:
                raise HTTPException(status_code=502, detail="Open-Meteo returned a non-numeric PM2.5 value") from error
            if not np.isfinite(concentration):
                raise HTTPException(status_code=502, detail="Open-Meteo returned a non-finite PM2.5 value")
            history.append(concentration)

    return history if len(history) >= 24 else None


class ModelServingService:
    def __init__(self, bundle_dir: Path | None = None) -> None:
        self.bundle_dir = bundle_dir or Path(__file__).resolve().parents[2] / "model_bundle"
        self.models_dir = self.bundle_dir / "models"
        self.schema = self._read_json("feature_schema.json")
        self.calibration = self._read_json("calibration_params_2024.json")
        self.cities: dict[str, dict[str, Any]] = self._read_json("city_station_registry.json")
        self.feature_cols: list[str] = self.schema["feature_cols"]
        self.cat_cols: list[str] = self.schema["cat_cols"]
        self.horizons: list[str] = self.schema["horizons"]
        self._validate_bundle()

        seed = pd.read_parquet(self.bundle_dir / "station_latest_seed.parquet")
        missing_seed_columns = set(self.feature_cols + ["station_id"]) - set(seed.columns)
        if missing_seed_columns:
            raise ValueError(f"Station seed is missing required columns: {sorted(missing_seed_columns)}")
        self.seed_by_station = seed.set_index("station_id")

        self.lgb_models: dict[str, lgb.Booster] = {}
        for horizon in self.horizons:
            model_path = self.models_dir / f"lgbm_standard_{horizon}.txt"
            self._require_file(model_path)
            model = lgb.Booster(model_file=str(model_path))
            if model.num_feature() != len(self.feature_cols):
                raise ValueError(f"{model_path.name} does not match the feature schema")
            self.lgb_models[horizon] = model

        self.xgb_model: xgb.Booster | None = None
        if any(self.calibration[h]["weights_lgb_cb_xgb"][2] > 0 for h in self.horizons):
            xgb_path = self.models_dir / "xgb_multi_output_5horizons.json"
            self._require_file(xgb_path)
            self.xgb_model = xgb.Booster()
            self.xgb_model.load_model(str(xgb_path))
            self.xgb_model.set_param({"device": "cpu"})

        self.catboost_models: dict[str, CatBoostRegressor] = {}
        for horizon in CATBOOST_HORIZONS:
            if horizon not in self.horizons or self.calibration[horizon]["weights_lgb_cb_xgb"][1] <= 0:
                continue
            model_path = self.models_dir / f"catboost_gpu_{horizon}.cbm"
            self._require_file(model_path)
            model = CatBoostRegressor(task_type="CPU")
            model.load_model(str(model_path))
            self.catboost_models[horizon] = model

        self.quantile_models: dict[str, tuple[lgb.Booster, lgb.Booster]] = {}
        for horizon in ("t+1h", "t+24h"):
            lower_path = self.models_dir / f"lgbm_q10_{horizon}.txt"
            upper_path = self.models_dir / f"lgbm_q90_{horizon}.txt"
            if lower_path.exists() != upper_path.exists():
                raise FileNotFoundError(f"Both quantile model files are required for {horizon}")
            if lower_path.exists():
                self.quantile_models[horizon] = (
                    lgb.Booster(model_file=str(lower_path)),
                    lgb.Booster(model_file=str(upper_path)),
                )

        self.loaded_horizons = list(self.lgb_models)

    def _read_json(self, filename: str) -> Any:
        with (self.bundle_dir / filename).open(encoding="utf-8") as file:
            return json.load(file)

    @staticmethod
    def _require_file(path: Path) -> None:
        if not path.is_file():
            raise FileNotFoundError(f"Required model artifact is missing: {path}")

    def _validate_bundle(self) -> None:
        if not self.feature_cols or not self.horizons:
            raise ValueError("Feature schema must define features and forecast horizons")
        if not set(self.cat_cols).issubset(self.feature_cols):
            raise ValueError("Categorical columns must be included in the feature schema")
        city_data = [city for city in self.cities.values() if city.get("stations")]
        if not city_data:
            raise ValueError("City registry does not contain any stations")
        for horizon in self.horizons:
            if horizon not in self.calibration:
                raise ValueError(f"Calibration parameters are missing for {horizon}")
            weights = self.calibration[horizon].get("weights_lgb_cb_xgb", [])
            if len(weights) != 3 or any(weight < 0 for weight in weights):
                raise ValueError(f"Invalid ensemble weights for {horizon}")

    def list_cities(self) -> dict[str, object]:
        cities = [
            {
                "city": info["city"],
                "latitude": info["latitude"],
                "longitude": info["longitude"],
                "n_stations": info["n_stations"],
                "n_gold_stations": info["n_gold_stations"],
            }
            for info in self.cities.values()
        ]
        cities.sort(key=lambda city: (-int(city["n_gold_stations"]), str(city["city"])))
        return {"count": len(cities), "cities": cities}

    def build_feature_frame(
        self,
        city_info: dict[str, Any],
        live_history: list[float] | None,
        override_pm25: float | None,
        override_24h: float | None,
    ) -> tuple[pd.DataFrame, str]:
        now = datetime.now(timezone.utc)
        hour_rad = 2.0 * np.pi * now.hour / 24.0
        doy_rad = 2.0 * np.pi * now.timetuple().tm_yday / 365.25
        season_code = get_imd_season(now.month)
        rows: list[dict[str, Any]] = []

        for station in city_info["stations"]:
            station_id = station["station_id"]
            if station_id in self.seed_by_station.index:
                row = self.seed_by_station.loc[station_id, self.feature_cols].to_dict()
            else:
                row = {column: np.nan for column in self.feature_cols}
                row["station_idx"] = station["station_idx"]
                row["is_gold_station"] = station["is_gold_station"]
                row["station_clim_pm25"] = station["station_clim_pm25"]

            row.update(
                {
                    "hour_sin": float(np.sin(hour_rad)),
                    "hour_cos": float(np.cos(hour_rad)),
                    "doy_sin": float(np.sin(doy_rad)),
                    "doy_cos": float(np.cos(doy_rad)),
                    "imd_season": season_code,
                }
            )

            if live_history:
                history = np.asarray(live_history, dtype=np.float32)
                city_climate = max(
                    float(np.mean([item["station_clim_pm25"] for item in city_info["stations"]])),
                    10.0,
                )
                station_ratio = np.clip(station["station_clim_pm25"] / city_climate, 0.5, 1.8)
                scaled = history * station_ratio
                row["pm25"] = float(scaled[-1])
                for lag, offset in ((1, 2), (3, 4), (6, 7), (12, 13), (24, 25)):
                    if len(scaled) >= offset:
                        row[f"pm25_lag_{lag}h"] = float(scaled[-offset])
                row["pm25_roll_mean_3h"] = float(np.mean(scaled[-3:]))
                row["pm25_roll_min_3h"] = float(np.min(scaled[-3:]))
                row["pm25_roll_mean_12h"] = float(np.mean(scaled[-12:]))
                row["pm25_roll_mean_24h"] = float(np.mean(scaled[-24:]))
                row["pm25_roll_min_24h"] = float(np.min(scaled[-24:]))
                if len(scaled) >= 72:
                    row["pm25_roll_mean_72h"] = float(np.mean(scaled[-72:]))
                if len(scaled) >= 168:
                    row["pm25_roll_mean_168h"] = float(np.mean(scaled[-168:]))
                if len(scaled) >= 2:
                    row["pm25_diff_1h"] = float(scaled[-1] - scaled[-2])

            if override_pm25 is not None:
                row["pm25"] = float(override_pm25)
                row["pm25_roll_mean_3h"] = float(override_pm25)
            if override_24h is not None:
                row["pm25_roll_mean_24h"] = float(override_24h)
            rows.append(row)

        features = pd.DataFrame(rows, columns=self.feature_cols)
        for column in self.cat_cols:
            features[column] = pd.Categorical(
                features[column],
                categories=np.asarray([0, 1, 2, 3], dtype=np.int8),
            )
        source = (
            "explicit_sensor_override"
            if override_pm25 is not None or override_24h is not None
            else "live_open_meteo_reanalysis"
            if live_history
            else "historical_station_seed"
        )
        return features, source

    async def forecast_city(
        self,
        city_name: str,
        *,
        use_live: bool = True,
        override_pm25: float | None = None,
        override_24h: float | None = None,
    ) -> dict[str, object]:
        matched_key = next(
            (key for key in self.cities if key.casefold() == city_name.strip().casefold()),
            None,
        )
        if matched_key is None:
            raise HTTPException(
                status_code=404,
                detail=f"City '{city_name}' not found. Query GET /api/v1/cities for supported cities.",
            )

        city_info = self.cities[matched_key]
        live_history = None
        latitude, longitude = city_info["latitude"], city_info["longitude"]
        if use_live and override_pm25 is None and latitude is not None and longitude is not None:
            live_history = await fetch_live_pm25_history(latitude, longitude)

        features, source = self.build_feature_frame(
            city_info,
            live_history,
            override_pm25,
            override_24h,
        )
        station_weights = np.asarray(
            [2.0 if station["is_gold_station"] == 1 else 1.0 for station in city_info["stations"]],
            dtype=np.float32,
        )
        station_weights /= station_weights.sum()
        xgb_predictions = None
        if self.xgb_model is not None:
            xgb_matrix = xgb.DMatrix(features, enable_categorical=True)
            xgb_predictions = self.xgb_model.predict(xgb_matrix)
            if xgb_predictions.ndim != 2 or xgb_predictions.shape[1] != len(XGBOOST_HORIZONS):
                raise ValueError("XGBoost model returned an unexpected multi-horizon shape")
        forecasts: dict[str, dict[str, object]] = {}

        for horizon in self.horizons:
            calibration = self.calibration[horizon]
            weight_lgb, weight_cb, weight_xgb = calibration["weights_lgb_cb_xgb"]
            z_lgb = self.lgb_models[horizon].predict(features).astype(np.float32)
            if calibration["use_smear_lgb"]:
                pm25_stations = np.maximum(calibration["phi_lgb"] * np.exp(z_lgb) - 1.0, 0.0)
            else:
                pm25_stations = np.maximum(np.expm1(z_lgb), 0.0)
            blended = weight_lgb * pm25_stations

            if weight_xgb > 0:
                if xgb_predictions is None or horizon not in XGBOOST_HORIZONS:
                    raise ValueError(f"XGBoost model is required for {horizon} by calibration")
                horizon_index = XGBOOST_HORIZONS.index(horizon)
                pm25_xgb = np.maximum(
                    calibration["phi_xgb"] * np.exp(xgb_predictions[:, horizon_index]) - 1.0,
                    0.0,
                )
                blended += weight_xgb * pm25_xgb

            if weight_cb > 0:
                model = self.catboost_models.get(horizon)
                if model is None:
                    raise ValueError(f"CatBoost model is required for {horizon} by calibration")
                catboost_features = features.copy()
                for column in self.cat_cols:
                    catboost_features[column] = (
                        catboost_features[column].astype(np.float32).fillna(-1).astype(np.int32)
                    )
                z_cb = model.predict(catboost_features).astype(np.float32)
                pm25_cb = np.maximum(calibration["phi_cb"] * np.exp(z_cb) - 1.0, 0.0)
                blended += weight_cb * pm25_cb

            city_pm25 = float(np.sum(blended * station_weights))
            category = classify_cpcb(city_pm25, calibration["tuned_cpcb_bp"])
            result: dict[str, object] = {
                "pm25_ugm3": round(city_pm25, 1),
                "cpcb_aqi": pm25_to_aqi(city_pm25),
                "aqi_category": category,
                "advisory": AQI_ADVISORIES[category],
            }

            quantile_models = self.quantile_models.get(horizon)
            if quantile_models is not None:
                lower_model, upper_model = quantile_models
                lower = np.maximum(np.expm1(lower_model.predict(features)), 0.0)
                upper = np.maximum(np.expm1(upper_model.predict(features)), 0.0)
                lower_city = float(np.sum(lower * station_weights))
                upper_city = max(float(np.sum(upper * station_weights)), lower_city)
                result["interval_80pct_pm25"] = [round(lower_city, 1), round(upper_city, 1)]
                result["interval_80pct_aqi"] = [pm25_to_aqi(lower_city), pm25_to_aqi(upper_city)]
            forecasts[horizon] = result

        return {
            "city": city_info["city"],
            "coordinates": {"latitude": latitude, "longitude": longitude},
            "stations_aggregated": city_info["n_stations"],
            "feature_source": source,
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "forecasts": forecasts,
        }


def get_model_serving(request: Request) -> ModelServingService:
    service = getattr(request.app.state, "model_serving", None)
    if service is None:
        with MODEL_SERVICE_LOCK:
            service = getattr(request.app.state, "model_serving", None)
            if service is None:
                service = ModelServingService()
                request.app.state.model_serving = service
    return service
