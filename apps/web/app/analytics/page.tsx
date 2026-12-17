"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";

import { useAirQuality } from "@/lib/air-quality-context";
import {
  apiGet,
  formatTimestamp,
  getAnalyticsQuery,
  type AnalyticsOverview,
  type AnalyticsPollutants,
  type AnalyticsTrends,
} from "@/lib/airscope-api";

const periods = [
  { label: "24 hours", days: 1 },
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
];

const pollutantColors = ["#e8996c", "#e2b65f", "#79aaa0", "#8293c2", "#9b8cb9", "#79a677"];

function TrendChart({ points }: { points: AnalyticsTrends["points"] }) {
  const width = 440;
  const height = 100;
  const coordinates = points.map((point, index) => [
    (index / Math.max(points.length - 1, 1)) * width,
    height - (Math.min(Math.max(point.aqi, 0), 500) / 500) * height,
  ] as const);
  const polyline = coordinates.map(([x, y]) => `${x},${y}`).join(" ");

  return (
    <>
      <div className="analytics-line-chart">
        <div className="analytics-y-labels"><span>500</span><span>375</span><span>250</span><span>125</span><span>0</span></div>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="AQI trend returned by the analytics API">
          {[0, 1, 2, 3, 4].map((row) => <line key={row} x1="0" x2={width} y1={row * (height / 4)} y2={row * (height / 4)} className="chart-gridline" />)}
          {coordinates.length > 1 && <polyline points={polyline} className="analytics-polyline" />}
          {coordinates.map(([x, y], index) => <circle key={points[index].timestamp} cx={x} cy={y} r="2.5" className="forecast-point" />)}
        </svg>
      </div>
      {points.length > 0 && (
        <div className="analytics-x-labels">
          <span>{formatTimestamp(points[0].timestamp)}</span>
          <span>{formatTimestamp(points[points.length - 1].timestamp)}</span>
        </div>
      )}
    </>
  );
}

export default function AnalyticsPage() {
  const { cities, selectedCity, setSelectedCity } = useAirQuality();
  const [period, setPeriod] = useState(periods[1]);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [analyticsResult, setAnalyticsResult] = useState<{
    key: string;
    overview?: AnalyticsOverview;
    trends?: AnalyticsTrends;
    pollutants?: AnalyticsPollutants;
    error?: string;
  } | null>(null);
  const requestKey = `${selectedCity?.city ?? ""}:${period.days}:${refreshVersion}`;

  useEffect(() => {
    if (!selectedCity) return;
    const controller = new AbortController();
    const query = getAnalyticsQuery(selectedCity.city, period.days);
    const key = requestKey;
    Promise.all([
      apiGet<AnalyticsOverview>(`/api/v1/analytics/overview?${query}`, controller.signal),
      apiGet<AnalyticsTrends>(`/api/v1/analytics/trends?${query}`, controller.signal),
      apiGet<AnalyticsPollutants>(`/api/v1/analytics/pollutants?${query}`, controller.signal),
    ])
      .then(([nextOverview, nextTrends, nextPollutants]) => {
        setAnalyticsResult({
          key,
          overview: nextOverview,
          trends: nextTrends,
          pollutants: nextPollutants,
        });
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setAnalyticsResult({
          key,
          error: reason instanceof Error ? reason.message : "Could not load analytics.",
        });
      });

    return () => controller.abort();
  }, [selectedCity, period.days, refreshVersion, requestKey]);

  const activeResult = analyticsResult?.key === requestKey ? analyticsResult : null;
  const overview = activeResult?.overview;
  const trends = activeResult?.trends;
  const pollutantList = activeResult?.pollutants?.pollutants ?? [];
  const average = overview?.average_aqi;
  const maxPollutant = Math.max(...pollutantList.map((pollutant) => pollutant.average), 1);
  const loading = Boolean(selectedCity) && activeResult === null;
  const error = activeResult?.error ?? null;

  return (
    <div className="dashboard">
      <section className="page-intro page-intro-wide">
        <div>
          <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
          <h1>Air quality analytics</h1>
          <p>Explore observed air quality trends and pollutant averages from the analytics service.</p>
        </div>
        <div className="page-actions">
          <span className="data-note"><span className="note-dot" /> Analytics API</span>
          <button className="outline-action" type="button" onClick={() => setRefreshVersion((version) => version + 1)} disabled={loading}><RefreshCw size={14} /> Refresh</button>
          <button className="outline-action" type="button" onClick={() => window.print()}><Download size={15} /> Export report</button>
        </div>
      </section>

      {error && <div className="api-status api-error" role="alert">{error} Check that `AQI_ANALYTICS_URL` is configured on the API.</div>}

      <section className="analytics-toolbar panel">
        <label className="analytics-city">
          <span className="control-label">LOCATION</span>
          <select aria-label="Choose a location" value={selectedCity?.city ?? ""} onChange={(event) => setSelectedCity(event.target.value)} disabled={cities.length === 0}>
            {cities.map((city) => <option key={city.city} value={city.city}>{city.city}</option>)}
          </select>
        </label>
        <div className="analytics-period" role="group" aria-label="Analytics time period">
          {periods.map((range) => (
            <button key={range.label} type="button" className={period.label === range.label ? "selected" : ""} onClick={() => setPeriod(range)} aria-pressed={period.label === range.label}>
              {range.label}
            </button>
          ))}
        </div>
      </section>

      <section className="analytics-stat-grid" aria-label="Air quality summary">
        <article className="metric-card analytics-stat"><span className="metric-name">AVERAGE AQI</span><strong>{average == null ? "—" : average.toFixed(1)}</strong><span className="stat-trend neutral">{overview?.city ?? selectedCity?.city ?? "Selected location"}</span></article>
        <article className="metric-card analytics-stat"><span className="metric-name">OBSERVATIONS</span><strong>{overview?.observation_count ?? "—"}</strong><span className="stat-trend neutral">In selected period</span></article>
        <article className="metric-card analytics-stat"><span className="metric-name">MINIMUM AQI</span><strong>{overview?.minimum_aqi == null ? "—" : overview.minimum_aqi.toFixed(1)}</strong><span className="stat-trend neutral">Selected period</span></article>
        <article className="metric-card analytics-stat"><span className="metric-name">MAXIMUM AQI</span><strong>{overview?.maximum_aqi == null ? "—" : overview.maximum_aqi.toFixed(1)}</strong><span className="stat-trend neutral">Selected period</span></article>
      </section>

      <section className="analytics-main-grid">
        <article className="panel analytics-trend-panel">
          <div className="panel-heading"><div><div className="section-title">AQI over time</div><div className="section-subtitle">{trends?.city ?? selectedCity?.city ?? "Selected location"} · {period.label}</div></div><span className="trend-change">{loading ? "Loading…" : `${trends?.points.length ?? 0} points`}</span></div>
          <div className="analytics-chart-legend"><span /> Observed AQI from analytics API</div>
          {trends && trends.points.length > 0 ? <TrendChart points={trends.points} /> : <div className="api-empty">{loading ? "Loading trend data…" : "No trend observations were returned."}</div>}
        </article>

        <article className="panel pollutant-breakdown">
          <div className="panel-heading"><div><div className="section-title">Pollutant averages</div><div className="section-subtitle">Concentrations for {period.label}</div></div></div>
          {pollutantList.length > 0 ? (
            <div className="breakdown-list">
              {pollutantList.map((pollutant, index) => (
                <div className="breakdown-row" key={pollutant.name}>
                  <div className="breakdown-label"><i style={{ backgroundColor: pollutantColors[index % pollutantColors.length] }} /><span><strong>{pollutant.name}</strong><small>Period average</small></span></div>
                  <div className="breakdown-reading"><strong>{pollutant.average.toFixed(1)}</strong><small>{pollutant.unit}</small></div>
                  <div className="breakdown-track"><span style={{ width: `${Math.min(pollutant.average / maxPollutant * 100, 100)}%`, backgroundColor: pollutantColors[index % pollutantColors.length] }} /></div>
                </div>
              ))}
            </div>
          ) : <div className="api-empty">{loading ? "Loading pollutant data…" : "No pollutant averages were returned."}</div>}
        </article>
      </section>

      <section className="panel analytics-table-panel">
        <div className="panel-heading"><div><div className="section-title">Analytics coverage</div><div className="section-subtitle">Time range returned by the service</div></div><span className="table-updated">{loading ? "Loading…" : "API response"}</span></div>
        <div className="analytics-coverage">
          <span><strong>From</strong>{overview?.start ? formatTimestamp(overview.start) : "—"}</span>
          <span><strong>To</strong>{overview?.end ? formatTimestamp(overview.end) : "—"}</span>
          <span><strong>Location</strong>{overview?.city ?? selectedCity?.city ?? "—"}</span>
        </div>
      </section>
      <footer className="dashboard-footer"><span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span><span>Analytics observations are provided by the configured analytics service.</span></footer>
    </div>
  );
}
