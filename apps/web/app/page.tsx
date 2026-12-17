"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ChartNoAxesCombined, MapPin, RefreshCw, Wind } from "lucide-react";

import { useAirQuality } from "@/lib/air-quality-context";
import { formatHorizon, formatTimestamp } from "@/lib/airscope-api";

function ForecastChart({ values, labels }: { values: number[]; labels: string[] }) {
  const width = 720;
  const height = 190;
  const points = values.map((value, index) => {
    const x = 5 + (index / Math.max(values.length - 1, 1)) * (width - 10);
    const y = 14 + ((500 - value) / 500) * (height - 30);
    return [x, y] as const;
  });
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const area = `${line} L ${width - 5} ${height - 16} L 5 ${height - 16} Z`;

  return (
    <div className="chart-wrap">
      <div className="chart-y-labels" aria-hidden="true">
        <span>500</span><span>375</span><span>250</span><span>125</span><span>0</span>
      </div>
      <svg className="forecast-chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Model AQI forecast by horizon">
        <defs>
          <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#83bd8c" stopOpacity=".25" />
            <stop offset="100%" stopColor="#83bd8c" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((row) => {
          const y = 14 + (row / 4) * (height - 30);
          return <line key={row} x1="5" x2={width - 5} y1={y} y2={y} className="chart-gridline" />;
        })}
        <path d={area} fill="url(#chartFill)" />
        <path d={line} className="chart-line" />
        {points.map(([x, y], index) => <circle key={labels[index]} cx={x} cy={y} r="3.5" className="chart-dot" />)}
      </svg>
      <div className="chart-x-labels" aria-hidden="true">
        {labels.map((label, index) => (
          <span key={label} style={{ left: `${(index / Math.max(labels.length - 1, 1)) * 100}%` }}>{label}</span>
        ))}
      </div>
      <div className="chart-model-tag"><span /> Forecast model</div>
    </div>
  );
}

export default function Home() {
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
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const activeForecast = forecast?.city === selectedCity?.city ? forecast : null;
  const forecastEntries = Object.entries(activeForecast?.forecasts ?? {});
  const nextHour = activeForecast?.forecasts["t+1h"] ?? Object.values(activeForecast?.forecasts ?? {})[0];
  const nextDay = activeForecast?.forecasts["t+24h"];
  const values = forecastEntries.map(([, result]) => result.cpcb_aqi);
  const labels = forecastEntries.map(([horizon]) => formatHorizon(horizon));

  return (
    <div className="dashboard">
      <section className="page-intro">
        <div>
          <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
          <h1>Air quality briefing</h1>
          <p>Model-backed forecasts for locations in the station registry.</p>
        </div>
        <div className="intro-meta">
          <span className="data-note"><span className="note-dot" /> {activeForecast?.feature_source.replaceAll("_", " ") ?? "Model data"}</span>
          <span className="date-display">{activeForecast ? formatTimestamp(activeForecast.generated_at_utc) : "Live forecast"}</span>
        </div>
      </section>

      {error && <div className="api-status api-error" role="alert">{error}</div>}
      {loadingCities && <div className="api-status" role="status">Loading available locations…</div>}
      {!loadingCities && cities.length === 0 && !error && <div className="api-status" role="status">The API has no supported locations yet.</div>}

      <section className="primary-grid" aria-label="Air quality forecast overview">
        <article className="aqi-card">
          <div className="aqi-card-top">
            <div>
              <div className="card-overline">NEXT-HOUR FORECAST</div>
              <button
                className="city-select"
                type="button"
                onClick={() => setCityMenuOpen(!cityMenuOpen)}
                aria-expanded={cityMenuOpen}
                disabled={cities.length === 0}
              >
                <MapPin size={16} aria-hidden="true" />
                <span>{selectedCity?.city ?? "No locations available"}</span>
                <span aria-hidden="true">⌄</span>
              </button>
              <div className="city-region">
                {selectedCity?.latitude != null && selectedCity.longitude != null
                  ? `${selectedCity.latitude.toFixed(3)}, ${selectedCity.longitude.toFixed(3)}`
                  : "Station registry · coordinates unavailable"}
              </div>
            </div>
            {cityMenuOpen && cities.length > 0 && (
              <div className="city-menu" role="listbox" aria-label="Choose a location">
                {cities.map((city) => (
                  <button
                    key={city.city}
                    type="button"
                    role="option"
                    aria-selected={selectedCity?.city === city.city}
                    onClick={() => {
                      setSelectedCity(city.city);
                      setCityMenuOpen(false);
                    }}
                  >
                    <span>{city.city}</span><small>{city.n_stations} stations</small>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="aqi-main">
            <div className="aqi-copy">
              <span className="aqi-label">CPCB AQI</span>
              <div className="aqi-category">{nextHour?.aqi_category ?? (loadingForecast ? "Loading" : "Unavailable")}</div>
              <div className="aqi-change"><Wind size={13} /> {nextHour ? `${nextHour.pm25_ugm3.toFixed(1)} µg/m³ PM2.5` : "Forecast model"}</div>
            </div>
            <svg className="aqi-ring" viewBox="0 0 132 132" role="img" aria-label={`Forecast AQI ${nextHour?.cpcb_aqi ?? "unavailable"}`}>
              <circle cx="66" cy="66" r="54" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="8" />
              <circle cx="66" cy="66" r="54" fill="none" stroke="#c7ed98" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(2 * Math.PI * 54 * Math.min((nextHour?.cpcb_aqi ?? 0) / 500, 1))} ${2 * Math.PI * 54}`} transform="rotate(-90 66 66)" />
              <text x="66" y="63" textAnchor="middle" className="ring-value">{nextHour?.cpcb_aqi ?? "—"}</text>
              <text x="66" y="82" textAnchor="middle" className="ring-caption">CPCB AQI</text>
            </svg>
          </div>

          <div className="aqi-divider" />
          <div className="health-note">
            <span className="health-icon"><Activity size={16} /></span>
            <span>
              <strong>{nextHour?.advisory ?? "Forecast advisory unavailable."}</strong>
              <small>Advisory from the selected forecast category.</small>
            </span>
          </div>
        </article>

        <article className="panel forecast-panel">
          <div className="panel-heading">
            <div><div className="section-title">AQI forecast</div><div className="section-subtitle">Calibrated model horizons for {selectedCity?.city ?? "selected location"}</div></div>
            <button className="outline-action" type="button" onClick={refreshForecast} disabled={loadingForecast}><RefreshCw size={14} /> Refresh</button>
          </div>
          <div className="chart-legend"><span className="legend-line" /> Predicted CPCB AQI <span className="legend-muted">·</span> {loadingForecast ? "Updating…" : "API model forecast"}</div>
          {values.length > 0 ? <ForecastChart values={values} labels={labels} /> : <div className="api-empty">Forecast points will appear when the API responds.</div>}
          <div className="forecast-footer">
            <span><span className="forecast-dot" /> Stations aggregated <strong>{activeForecast?.stations_aggregated ?? "—"}</strong></span>
            <Link className="forecast-link" href="/forecasts">View full forecast <ChartNoAxesCombined size={14} /></Link>
          </div>
        </article>
      </section>

      <section className="metric-grid" aria-label="Forecast metrics">
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon temp"><Wind size={17} /></span><span className="metric-name">Next-hour PM2.5</span></div>
          <div className="metric-value">{nextHour?.pm25_ugm3.toFixed(1) ?? "—"}<span>µg/m³</span></div>
          <div className="metric-foot"><span>Calibrated model estimate</span></div>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon humidity"><ChartNoAxesCombined size={17} /></span><span className="metric-name">24-hour PM2.5</span></div>
          <div className="metric-value">{nextDay?.pm25_ugm3.toFixed(1) ?? "—"}<span>µg/m³</span></div>
          <div className="metric-foot"><span>Forecast horizon</span></div>
        </article>
        <article className="metric-card">
          <div className="metric-top"><span className="metric-icon wind"><MapPin size={17} /></span><span className="metric-name">Stations aggregated</span></div>
          <div className="metric-value">{activeForecast?.stations_aggregated ?? "—"}</div>
          <div className="metric-foot"><span>{selectedCity?.city ?? "No location selected"}</span></div>
        </article>
        <article className="metric-card source-card">
          <div className="source-card-top"><span className="source-icon"><Activity size={15} /></span><span>DATA SOURCE</span><span className="source-live"><i /> API</span></div>
          <div className="source-count">{activeForecast ? "Ready" : loadingForecast ? "Loading" : "Unavailable"} <span>forecast service</span></div>
          <div className="source-bottom"><span>{activeForecast?.feature_source.replaceAll("_", " ") ?? "Model service"}</span></div>
        </article>
      </section>

      <section className="details-grid" aria-label="Forecast details">
        <article className="panel pollutant-panel">
          <div className="panel-heading"><div><div className="section-title">Forecast PM2.5</div><div className="section-subtitle">Calibrated model concentrations</div></div></div>
          <div className="pollutant-list">
            {nextHour && (
              <div className="pollutant-row" key="t+1h">
                <div className="pollutant-heading"><span className="pollutant-name">{formatHorizon("t+1h")}</span><span className="pollutant-reading">{nextHour.pm25_ugm3.toFixed(1)} <small>µg/m³</small></span></div>
                <div className="pollutant-track"><span style={{ width: `${Math.min(nextHour.pm25_ugm3 / 250 * 100, 100)}%`, backgroundColor: "#ed9c70" }} /></div>
                <span className={`pollutant-status ${nextHour.aqi_category.toLowerCase().replace(" ", "-")}`}>{nextHour.aqi_category}</span>
              </div>
            )}
            {nextDay && (
              <div className="pollutant-row" key="t+24h">
                <div className="pollutant-heading"><span className="pollutant-name">{formatHorizon("t+24h")}</span><span className="pollutant-reading">{nextDay.pm25_ugm3.toFixed(1)} <small>µg/m³</small></span></div>
                <div className="pollutant-track"><span style={{ width: `${Math.min(nextDay.pm25_ugm3 / 250 * 100, 100)}%`, backgroundColor: "#e8bd66" }} /></div>
                <span className={`pollutant-status ${nextDay.aqi_category.toLowerCase().replace(" ", "-")}`}>{nextDay.aqi_category}</span>
              </div>
            )}
          </div>
          <Link className="text-link" href="/analytics">Explore air quality analytics <ChartNoAxesCombined size={14} /></Link>
        </article>

        <article className="panel outlook-panel">
          <div className="panel-heading"><div><div className="section-title">24-hour outlook</div><div className="section-subtitle">Calibrated station-aggregate forecast</div></div><span className="outlook-badge">{nextDay?.aqi_category ?? "—"}</span></div>
          <div className="outlook-insight"><span className="insight-icon"><Activity size={15} /></span><span>{nextDay?.advisory ?? "A 24-hour outlook is not available for this location."}</span></div>
        </article>

        <article className="panel nearby-panel">
          <div className="panel-heading"><div><div className="section-title">Forecast horizons</div><div className="section-subtitle">Results for {selectedCity?.city ?? "selected location"}</div></div></div>
          <div className="nearby-list">
            {forecastEntries.map(([horizon, result]) => (
              <div className="nearby-row" key={horizon}>
                <span className="nearby-marker green"><ChartNoAxesCombined size={15} /></span>
                <span className="nearby-name"><strong>{formatHorizon(horizon)}</strong><small>{result.pm25_ugm3.toFixed(1)} µg/m³ PM2.5</small></span>
                <span className="nearby-aqi green"><strong>{result.cpcb_aqi}</strong><small>AQI</small></span>
              </div>
            ))}
          </div>
          <Link className="text-link" href="/map">View available locations <MapPin size={14} /></Link>
        </article>
      </section>

      <footer className="dashboard-footer">
        <span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span>
        <span>Model estimates · AQI forecasts are not health measurements.</span>
      </footer>
    </div>
  );
}
