export type AirscopeCity = {
  city: string;
  latitude: number | null;
  longitude: number | null;
  n_stations: number;
  n_gold_stations: number;
};

export type CityForecastValue = {
  pm25_ugm3: number;
  cpcb_aqi: number;
  aqi_category: string;
  advisory: string;
  interval_80pct_pm25?: [number, number];
  interval_80pct_aqi?: [number, number];
};

export type CityForecast = {
  city: string;
  coordinates: { latitude: number | null; longitude: number | null };
  stations_aggregated: number;
  feature_source: string;
  generated_at_utc: string;
  forecasts: Record<string, CityForecastValue>;
};

export type AnalyticsOverview = {
  city: string;
  start: string;
  end: string;
  observation_count: number;
  average_aqi: number | null;
  minimum_aqi: number | null;
  maximum_aqi: number | null;
};

export type AnalyticsTrendPoint = {
  timestamp: string;
  aqi: number;
};

export type AnalyticsTrends = {
  city: string;
  points: AnalyticsTrendPoint[];
};

export type AnalyticsPollutant = {
  name: string;
  average: number;
  unit: string;
};

export type AnalyticsPollutants = {
  city: string;
  pollutants: AnalyticsPollutant[];
};

const API_BASE_URL = (process.env.NEXT_PUBLIC_AIRSCOPE_API_URL || "http://localhost:8000")
  .replace(/\/+$/, "");

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new Error(`Could not connect to the Airscope API at ${API_BASE_URL}.`);
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}.`;
    try {
      const payload: { detail?: string } = await response.json();
      if (payload.detail) detail = payload.detail;
    } catch {
      // Keep the HTTP status message when the server does not return JSON.
    }
    throw new Error(detail);
  }

  return response.json() as Promise<T>;
}

export function getAnalyticsQuery(city: string, days: number) {
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    city,
    start: start.toISOString(),
    end: end.toISOString(),
  });
  return params.toString();
}

export function formatHorizon(horizon: string): string {
  if (horizon === "next24h_mean") return "Next 24h avg";
  return horizon.replace("t+", "").replace("h", " hr");
}

export function formatTimestamp(timestamp: string): string {
  return `${new Date(timestamp).toISOString().replace("T", " ").slice(0, 16)} UTC`;
}
