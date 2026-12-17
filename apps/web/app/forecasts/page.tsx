"use client";

import { ArrowUpRight, Download, RefreshCw } from "lucide-react";

import { useAirQuality } from "@/lib/air-quality-context";
import { formatHorizon, formatTimestamp } from "@/lib/airscope-api";

function TrendChart({ values, labels }: { values: number[]; labels: string[] }) {
  const width = 900;
  const height = 220;
  const points = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = 12 + ((500 - value) / 500) * (height - 24);
    return [x, y] as const;
  });
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return (
    <div className="trend-chart">
      <div className="trend-y-labels" aria-hidden="true"><span>500</span><span>375</span><span>250</span><span>125</span><span>0</span></div>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Model AQI forecast by horizon">
        <defs>
          <linearGradient id="forecastArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#83bd8c" stopOpacity=".25" />
            <stop offset="100%" stopColor="#83bd8c" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((row) => {
          const y = 12 + (row / 4) * (height - 24);
          return <line key={row} x1="0" x2={width} y1={y} y2={y} className="chart-gridline" />;
        })}
        <path d={area} fill="url(#forecastArea)" />
        <path d={line} className="chart-line" />
        {points.map(([x, y], index) => <circle key={labels[index]} cx={x} cy={y} r="4" className="forecast-point" />)}
      </svg>
      <div className="trend-x-labels">
        {labels.map((label, index) => <span key={label} style={{ left: `${(index / Math.max(labels.length - 1, 1)) * 100}%` }}>{label}</span>)}
      </div>
    </div>
  );
}

export default function ForecastsPage() {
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
  const entries = Object.entries(activeForecast?.forecasts ?? {});
  const values = entries.map(([, result]) => result.cpcb_aqi);
  const labels = entries.map(([horizon]) => formatHorizon(horizon));
  const nextHour = activeForecast?.forecasts["t+1h"] ?? Object.values(activeForecast?.forecasts ?? {})[0];
  const nextDay = activeForecast?.forecasts["t+24h"] ?? activeForecast?.forecasts.next24h_mean;
  const peak = entries.reduce<[string, number] | null>(
    (current, [horizon, result]) => !current || result.cpcb_aqi > current[1]
      ? [horizon, result.cpcb_aqi]
      : current,
    null,
  );

  return (
    <div className="dashboard">
      <section className="page-intro page-intro-wide">
        <div>
          <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
          <h1>Air quality forecasts</h1>
          <p>Explore calibrated PM2.5 and CPCB AQI predictions across model horizons.</p>
        </div>
        <div className="page-actions">
          <span className="data-note"><span className="note-dot" /> {activeForecast?.feature_source.replaceAll("_", " ") ?? "Model forecast"}</span>
          <button className="outline-action" type="button" onClick={refreshForecast} disabled={loadingForecast}><RefreshCw size={14} /> Refresh</button>
          <button className="outline-action" type="button" onClick={() => window.print()}><Download size={15} /> Export report</button>
        </div>
      </section>

      {error && <div className="api-status api-error" role="alert">{error}</div>}
      {loadingCities && <div className="api-status" role="status">Loading available locations…</div>}

      <section className="forecast-controls panel">
        <div className="forecast-city-control">
          <span className="control-label">LOCATION</span>
          <label className="select-control">
            <span>{selectedCity?.city ?? "No locations available"}</span>
            <select aria-label="Choose a location" value={selectedCity?.city ?? ""} onChange={(event) => setSelectedCity(event.target.value)} disabled={cities.length === 0}>
              {cities.map((city) => <option key={city.city} value={city.city}>{city.city} · {city.n_stations} stations</option>)}
            </select>
          </label>
        </div>
        <div className="forecast-city-control">
          <span className="control-label">FORECAST SOURCE</span>
          <span className="date-range-label">{activeForecast?.feature_source.replaceAll("_", " ") ?? (loadingForecast ? "Loading model…" : "Awaiting API")}</span>
        </div>
        <div className="forecast-city-control">
          <span className="control-label">UPDATED</span>
          <span className="date-range-label">{activeForecast ? formatTimestamp(activeForecast.generated_at_utc) : "—"}</span>
        </div>
      </section>

      <section className="forecast-summary-grid" aria-label="Forecast summary">
        <article className="metric-card forecast-summary-card">
          <div className="metric-name">NEXT-HOUR AQI</div>
          <div className="metric-value">{nextHour?.cpcb_aqi ?? "—"} <span className="aqi-condition">{nextHour?.aqi_category ?? "Unavailable"}</span></div>
          <div className="metric-foot"><span>{nextHour ? `${nextHour.pm25_ugm3.toFixed(1)} µg/m³ PM2.5` : "Waiting for model response"}</span></div>
        </article>
        <article className="metric-card forecast-summary-card">
          <div className="metric-name">HIGHEST PREDICTED AQI</div>
          <div className="metric-value">{peak?.[1] ?? "—"} <span className="aqi-condition">{peak ? formatHorizon(peak[0]) : ""}</span></div>
          <div className="metric-foot"><span>Highest value in returned horizons</span></div>
        </article>
        <article className="metric-card forecast-summary-card">
          <div className="metric-name">24-HOUR MEAN</div>
          <div className="metric-value">{activeForecast?.forecasts.next24h_mean?.cpcb_aqi ?? "—"} <span className="aqi-condition">{activeForecast?.forecasts.next24h_mean?.aqi_category ?? "Unavailable"}</span></div>
          <div className="metric-foot"><span>{activeForecast?.forecasts.next24h_mean ? `${activeForecast.forecasts.next24h_mean.pm25_ugm3.toFixed(1)} µg/m³ PM2.5` : "No daily mean returned"}</span></div>
        </article>
      </section>

      <section className="panel forecast-detail-panel">
        <div className="panel-heading">
          <div><div className="section-title">Predicted AQI by horizon</div><div className="section-subtitle">{selectedCity?.city ?? "Selected location"} · CPCB AQI scale</div></div>
          <div className="chart-legend"><span className="legend-line" /> Predicted AQI · {loadingForecast ? "Updating…" : "Model API"}</div>
        </div>
        {values.length > 0 ? <TrendChart values={values} labels={labels} /> : <div className="api-empty">Forecast data will appear when the API responds.</div>}
        <div className="forecast-thresholds">
          <span><i className="threshold-good" /> Good / Satisfactory <strong>0–100 AQI</strong></span>
          <span><i className="threshold-moderate" /> Moderate <strong>101–200 AQI</strong></span>
          <span><i className="threshold-poor" /> Poor and above <strong>201–500 AQI</strong></span>
        </div>
      </section>

      <section className="forecast-summary-grid" aria-label="Forecast detail values">
        {entries.map(([horizon, result]) => (
          <article className="metric-card forecast-summary-card" key={horizon}>
            <div className="metric-name">{formatHorizon(horizon).toUpperCase()}</div>
            <div className="metric-value">{result.cpcb_aqi} <span className="aqi-condition">{result.aqi_category}</span></div>
            <div className="metric-foot">
              <span>{result.pm25_ugm3.toFixed(1)} µg/m³ PM2.5</span>
              {result.interval_80pct_pm25 && <span>80% range {result.interval_80pct_pm25[0]}–{result.interval_80pct_pm25[1]}</span>}
            </div>
          </article>
        ))}
      </section>

      <section className="panel forecast-advisory">
        <span className="insight-icon"><ArrowUpRight size={18} /></span>
        <div><div className="section-title">Forecast advisory</div><p>{nextDay?.advisory ?? "Advisories will be shown when a forecast is available. Model estimates may not reflect conditions at individual locations."}</p></div>
      </section>
      <footer className="dashboard-footer"><span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span><span>Model estimates · Forecasts are not health measurements.</span></footer>
    </div>
  );
}
