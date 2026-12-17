"use client";

import { Activity, MapPin, RefreshCw } from "lucide-react";

import { useAirQuality } from "@/lib/air-quality-context";

function aqiTone(aqi: number): string {
  if (aqi <= 100) return "good";
  if (aqi <= 200) return "moderate";
  return "poor";
}

export default function MapPage() {
  const {
    cities,
    selectedCity,
    forecast,
    loadingCities,
    loadingForecast,
    error,
    setSelectedCity,
    refreshForecast,
  } = useAirQuality();
  const activeForecast = forecast?.city === selectedCity?.city ? forecast : null;
  const current = activeForecast?.forecasts["t+1h"] ?? Object.values(activeForecast?.forecasts ?? {})[0];

  return (
    <div className="dashboard">
      <section className="page-intro page-intro-wide">
        <div>
          <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
          <h1>Location coverage</h1>
          <p>Browse locations available in the trained model registry.</p>
        </div>
        <div className="page-actions">
          <span className="data-note"><span className="note-dot" /> {activeForecast?.feature_source.replaceAll("_", " ") ?? "Model API"}</span>
          <button className="outline-action" type="button" onClick={refreshForecast} disabled={loadingForecast}><RefreshCw size={14} /> Refresh forecast</button>
        </div>
      </section>

      {error && <div className="api-status api-error" role="alert">{error}</div>}
      {loadingCities && <div className="api-status" role="status">Loading locations…</div>}

      <section className="map-toolbar panel">
        <div className="map-city-tabs" role="group" aria-label="Choose a supported location">
          {cities.map((city) => (
            <button
              type="button"
              key={city.city}
              onClick={() => setSelectedCity(city.city)}
              className={selectedCity?.city === city.city ? "selected" : ""}
              aria-pressed={selectedCity?.city === city.city}
            >
              {city.city}
            </button>
          ))}
          {!loadingCities && cities.length === 0 && <span className="map-empty">No locations returned by the API.</span>}
        </div>
      </section>

      <section className="map-layout" aria-label="Model coverage details">
        <div className="map-canvas panel">
          <div className="map-map-label"><MapPin size={14} /> {selectedCity?.city ?? "No location selected"}</div>
          <div className="map-legend"><span><i className="good" /> City aggregate</span></div>
          <div className="coverage-summary">
            <div className="coverage-icon"><Activity size={21} /></div>
            <div className="section-title">City-level model forecast</div>
            {current ? (
              <>
                <strong className={`coverage-aqi ${aqiTone(current.cpcb_aqi)}`}>{current.cpcb_aqi}</strong>
                <span className={`aqi-pill ${aqiTone(current.cpcb_aqi)}`}>{current.aqi_category} · next-hour forecast</span>
                <p>{current.pm25_ugm3.toFixed(1)} µg/m³ predicted PM2.5 across {activeForecast?.stations_aggregated ?? selectedCity?.n_stations ?? 0} aggregated stations.</p>
              </>
            ) : (
              <p>{loadingForecast ? "Loading model forecast…" : "A forecast will appear when the API responds."}</p>
            )}
            {selectedCity?.latitude == null || selectedCity.longitude == null
              ? <div className="coverage-warning">Geographic coordinates are not present in this registry. Station markers and neighborhood-level readings cannot be shown.</div>
              : <p className="coverage-coordinates">Registry coordinates: {selectedCity.latitude.toFixed(4)}, {selectedCity.longitude.toFixed(4)}</p>}
          </div>
          <div className="map-attribution">City aggregate only · no station-level coordinates in the API response</div>
        </div>

        <aside className="map-stations panel">
          <div className="panel-heading">
            <div><div className="section-title">Registry locations</div><div className="section-subtitle">{cities.length} available locations</div></div>
            <span className="station-count"><Activity size={13} /> API</span>
          </div>
          <div className="station-list">
            {cities.map((city) => (
              <button
                type="button"
                className={`station-row ${selectedCity?.city === city.city ? "active" : ""}`}
                key={city.city}
                onClick={() => setSelectedCity(city.city)}
              >
                <span className="station-pin good"><MapPin size={15} /></span>
                <span className="station-copy"><strong>{city.city}</strong><small>{city.n_gold_stations} gold / {city.n_stations} stations</small></span>
                <span className="station-aqi">{selectedCity?.city === city.city && current ? current.cpcb_aqi : "—"}<small>AQI</small></span>
              </button>
            ))}
          </div>
          <div className="wind-note"><Activity size={15} /><span>Forecasts aggregate station features; the API does not expose per-station readings.</span></div>
        </aside>
      </section>
      <footer className="dashboard-footer"><span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span><span>Model estimates · AQI forecasts are not health measurements.</span></footer>
    </div>
  );
}
