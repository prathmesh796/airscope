"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronDown, Download } from "lucide-react";

const forecastData: Record<string, number[]> = {
  "New Delhi": [156, 142, 134, 126, 118, 112, 107, 114, 124, 138, 150, 166, 172, 164, 159, 148, 136, 125, 116],
  Mumbai: [84, 81, 78, 75, 74, 78, 82, 86, 92, 89, 85, 80, 76, 73, 71, 68, 66, 64, 62],
  Bengaluru: [72, 74, 69, 67, 65, 68, 71, 76, 79, 77, 73, 70, 68, 64, 62, 60, 58, 56, 54],
  Kolkata: [128, 123, 117, 112, 108, 114, 120, 127, 136, 143, 151, 158, 162, 155, 148, 141, 136, 130, 124],
};

const days = [156, 142, 148, 138, 151, 163, 148];
const currentAqi: Record<string, number> = { "New Delhi": 156, Mumbai: 84, Bengaluru: 72, Kolkata: 128 };
const hours = ["12 AM", "2 AM", "4 AM", "6 AM", "8 AM", "10 AM", "12 PM", "2 PM", "4 PM", "6 PM", "8 PM", "10 PM"];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function TrendChart({ values, labels }: { values: number[]; labels: string[] }) {
  const width = 900;
  const height = 220;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = 12 + ((200 - value) / 200) * (height - 24);
    return [x, y] as const;
  });
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return (
    <div className="trend-chart">
      <div className="trend-y-labels" aria-hidden="true"><span>200</span><span>150</span><span>100</span><span>50</span><span>0</span></div>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Air quality index forecast chart">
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
        {points.map(([x, y], index) => index % Math.max(1, Math.floor(points.length / 6)) === 0 && (
          <circle key={index} cx={x} cy={y} r="3" className="forecast-point" />
        ))}
      </svg>
      <div className="trend-x-labels" aria-hidden="true">
        {labels.map((label, index) => <span key={label} style={{ left: `${(index / (labels.length - 1)) * 100}%` }}>{label}</span>)}
      </div>
    </div>
  );
}

export default function ForecastsPage() {
  const [city, setCity] = useState("New Delhi");
  const [period, setPeriod] = useState<"24h" | "7d">("24h");
  const values = period === "24h"
    ? forecastData[city]
    : days.map((value) => Math.round(value * currentAqi[city] / currentAqi["New Delhi"]));
  const labels = period === "24h" ? hours : weekdays;
  const peak = Math.max(...values);

  return (
    <div className="dashboard">
      <section className="page-intro page-intro-wide">
        <div>
          <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
          <h1>Air quality forecasts</h1>
          <p>Plan ahead with an illustrative outlook for the days ahead.</p>
        </div>
        <div className="page-actions">
          <span className="data-note"><span className="note-dot" /> Illustrative data</span>
          <button className="outline-action" type="button" onClick={() => window.print()}><Download size={15} /> Export report</button>
        </div>
      </section>

      <section className="forecast-controls panel">
        <div className="forecast-city-control">
          <span className="control-label">LOCATION</span>
          <label className="select-control">
            <span>{city}, India</span><ChevronDown size={15} />
            <select aria-label="Choose a city" value={city} onChange={(event) => setCity(event.target.value)}>
              {Object.keys(forecastData).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <div className="forecast-city-control">
          <span className="control-label">DATE RANGE</span>
          <span className="date-range-label"><CalendarDays size={15} /> {period === "24h" ? "Today, 25 Nov" : "25 Nov – 1 Dec"}</span>
        </div>
        <div className="segmented-control forecast-period" role="group" aria-label="Forecast period">
          <button className={period === "24h" ? "selected" : ""} type="button" onClick={() => setPeriod("24h")} aria-pressed={period === "24h"}>24 hours</button>
          <button className={period === "7d" ? "selected" : ""} type="button" onClick={() => setPeriod("7d")} aria-pressed={period === "7d"}>7 days</button>
        </div>
      </section>

      <section className="forecast-summary-grid" aria-label="Forecast summary">
        <article className="metric-card forecast-summary-card">
          <div className="metric-name">CURRENT AQI</div>
          <div className="metric-value">{values[0]} <span className="aqi-condition">Moderate</span></div>
          <div className="metric-foot"><span>Based on latest station readings</span></div>
        </article>
        <article className="metric-card forecast-summary-card">
          <div className="metric-name">EXPECTED PEAK</div>
          <div className="metric-value">{peak} <span className="aqi-condition">{period === "24h" ? "at 4:00 PM" : "weekly peak"}</span></div>
          <div className="metric-foot"><span>Peak air pollution expected today</span></div>
        </article>
        <article className="metric-card forecast-summary-card">
          <div className="metric-name">OUTLOOK</div>
          <div className="metric-value forecast-positive"><ArrowDownRight size={20} /> Improving</div>
          <div className="metric-foot"><span>Conditions should ease by evening</span></div>
        </article>
      </section>

      <section className="panel forecast-detail-panel">
        <div className="panel-heading">
          <div><div className="section-title">Predicted AQI trend</div><div className="section-subtitle">Forecast for {city} · India AQI scale</div></div>
          <div className="chart-legend"><span className="legend-line" /> Predicted AQI <span className="legend-muted">·</span> Updated just now</div>
        </div>
        <TrendChart values={values} labels={labels} />
        <div className="forecast-thresholds">
          <span><i className="threshold-good" /> Satisfactory <strong>0–100</strong></span>
          <span><i className="threshold-moderate" /> Moderate <strong>101–200</strong></span>
          <span><i className="threshold-poor" /> Poor <strong>201–300</strong></span>
        </div>
      </section>

      <section className="panel forecast-advisory">
        <span className="insight-icon"><ArrowUpRight size={18} /></span>
        <div><div className="section-title">A note on forecasts</div><p>Forecasts are illustrative estimates, not health advice. Actual conditions can vary by neighborhood and weather.</p></div>
      </section>
      <footer className="dashboard-footer"><span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span><span>Demo dashboard · AQI values are illustrative and not for health decisions.</span></footer>
    </div>
  );
}
