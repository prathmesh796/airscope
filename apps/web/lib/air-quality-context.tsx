"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  apiGet,
  type AirscopeCity,
  type CityForecast,
} from "@/lib/airscope-api";

type AirQualityContextValue = {
  cities: AirscopeCity[];
  selectedCity: AirscopeCity | null;
  forecast: CityForecast | null;
  loadingCities: boolean;
  loadingForecast: boolean;
  error: string | null;
  setSelectedCity: (city: string) => void;
  refreshForecast: () => void;
};

const AirQualityContext = createContext<AirQualityContextValue | null>(null);

export function AirQualityProvider({ children }: { children: ReactNode }) {
  const [cities, setCities] = useState<AirscopeCity[]>([]);
  const [selectedCityName, setSelectedCityName] = useState("");
  const [loadingCities, setLoadingCities] = useState(true);
  const [cityError, setCityError] = useState<string | null>(null);
  const [forecastState, setForecastState] = useState<{
    city: string;
    refreshVersion: number;
    forecast?: CityForecast;
    error?: string;
  } | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiGet<{ cities: AirscopeCity[] }>("/api/v1/cities", controller.signal)
      .then(({ cities: availableCities }) => {
        setCities(availableCities);
        setSelectedCityName((current) =>
          availableCities.some((city) => city.city === current)
            ? current
            : availableCities[0]?.city ?? "",
        );
        setCityError(null);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setCityError(error instanceof Error ? error.message : "Could not load available locations.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCities(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedCityName) return;
    const controller = new AbortController();
    const city = selectedCityName;
    apiGet<CityForecast>(
      `/api/v1/forecast/${encodeURIComponent(city)}?use_live=true`,
      controller.signal,
    )
      .then((result) => {
        setForecastState({ city, refreshVersion, forecast: result });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setForecastState({
          city,
          refreshVersion,
          error: error instanceof Error ? error.message : "Could not load the forecast.",
        });
      });

    return () => controller.abort();
  }, [selectedCityName, refreshVersion]);

  const selectedCity = useMemo(
    () => cities.find((city) => city.city === selectedCityName) ?? null,
    [cities, selectedCityName],
  );
  const hasCurrentForecast = forecastState?.city === selectedCityName
    && forecastState.refreshVersion === refreshVersion;
  const forecast = hasCurrentForecast ? forecastState.forecast ?? null : null;
  const loadingForecast = Boolean(selectedCityName) && !hasCurrentForecast;
  const refreshForecast = useCallback(() => setRefreshVersion((version) => version + 1), []);

  const value = useMemo(
    () => ({
      cities,
      selectedCity,
      forecast,
      loadingCities,
      loadingForecast,
      error: cityError ?? (hasCurrentForecast ? forecastState.error ?? null : null),
      setSelectedCity: setSelectedCityName,
      refreshForecast,
    }),
    [
      cities,
      selectedCity,
      forecast,
      loadingCities,
      loadingForecast,
      cityError,
      hasCurrentForecast,
      forecastState,
      refreshForecast,
    ],
  );

  return <AirQualityContext.Provider value={value}>{children}</AirQualityContext.Provider>;
}

export function useAirQuality(): AirQualityContextValue {
  const context = useContext(AirQualityContext);
  if (!context) {
    throw new Error("useAirQuality must be used within AirQualityProvider");
  }
  return context;
}
