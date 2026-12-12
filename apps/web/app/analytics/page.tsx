"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Download, Info } from "lucide-react";

const pollutantData = [
  { name: "PM2.5", label: "Fine particulate matter", concentration: "68.2", unit: "µg/m³", progress: 68, color: "#e8996c", change: -8.4 },
  { name: "PM10", label: "Coarse particulate matter", concentration: "112.6", unit: "µg/m³", progress: 56, color: "#e2b65f", change: -4.2 },
  { name: "NO₂", label: "Nitrogen dioxide", concentration: "24.8", unit: "µg/m³", progress: 31, color: "#79aaa0", change: 2.1 },
  { name: "CO", label: "Carbon monoxide", concentration: "0.7", unit: "mg/m³", progress: 18, color: "#8293c2", change: -1.6 },
  { name: "O₃", label: "Ground-level ozone", concentration: "31.4", unit: "µg/m³", progress: 39, color: "#9b8cb9", change: 5.3 },
  { name: "SO₂", label: "Sulfur dioxide", concentration: "8.6", unit: "µg/m³", progress: 11, color: "#79a677", change: -2.8 },
];

const trendPoints: Record<string, string> = {
  "24 hours": "0,72 40,61 80,67 120,51 160,57 200,43 240,52 280,35 320,44 360,26 400,34 440,21",
  "7 days": "0,76 40,68 80,72 120,51 160,57 200,45 240,53 280,30 320,39 360,25 400,32 440,18",
  "30 days": "0,81 40,77 80,62 120,68 160,55 200,61 240,46 280,51 320,33 360,40 400,27 440,20",
};

export default function AnalyticsPage() {
  const [period, setPeriod] = useState("7 days");
  const [city, setCity] = useState("New Delhi");
  const average = city === "New Delhi" ? 156 : city === "Mumbai" ? 84 : city === "Bengaluru" ? 72 : 128;
  const cityAdjustment = city === "Mumbai" ? 0.62 : city === "Bengaluru" ? 0.53 : city === "Kolkata" ? 0.84 : 1;

  return (
    <div className="dashboard">
      <section className="page-intro page-intro-wide">
        <div>
          <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
          <h1>Air quality analytics</h1>
          <p>Understand pollutant trends and compare readings across your city.</p>
        </div>
        <div className="page-actions"><span className="data-note"><span className="note-dot" /> Illustrative data</span><button className="outline-action" type="button" onClick={() => window.print()}><Download size={15} /> Export report</button></div>
      </section>

      <section className="analytics-toolbar panel">
        <label className="analytics-city">
          <span className="control-label">CITY</span>
          <select aria-label="Choose a city" value={city} onChange={(event) => setCity(event.target.value)}>{["New Delhi", "Mumbai", "Bengaluru", "Kolkata"].map((name) => <option key={name}>{name}</option>)}</select>
        </label>
        <div className="analytics-period" role="group" aria-label="Analytics time period">
          {["24 hours", "7 days", "30 days"].map((range) => <button key={range} type="button" className={period === range ? "selected" : ""} onClick={() => setPeriod(range)} aria-pressed={period === range}>{range}</button>)}
        </div>
      </section>

      <section className="analytics-stat-grid" aria-label="Air quality summary">
        <article className="metric-card analytics-stat"><span className="metric-name">AVERAGE AQI</span><strong>{average}</strong><span className="stat-trend good"><ArrowDownRight size={14} /> 7.2% <small>vs. previous period</small></span></article>
        <article className="metric-card analytics-stat"><span className="metric-name">PRIMARY POLLUTANT</span><strong>PM2.5</strong><span className="stat-trend neutral">68.2 <small>µg/m³ concentration</small></span></article>
        <article className="metric-card analytics-stat"><span className="metric-name">HEALTHY HOURS</span><strong>18 <small>/ 24</small></strong><span className="stat-trend good"><ArrowUpRight size={14} /> 2 hours <small>vs. previous period</small></span></article>
        <article className="metric-card analytics-stat"><span className="metric-name">DATA COVERAGE</span><strong>96<span>%</span></strong><span className="stat-trend neutral">12 <small>active monitoring stations</small></span></article>
      </section>

      <section className="analytics-main-grid">
        <article className="panel analytics-trend-panel">
          <div className="panel-heading"><div><div className="section-title">AQI over time</div><div className="section-subtitle">{city} · India AQI</div></div><span className="trend-change"><ArrowDownRight size={14} /> Improving</span></div>
          <div className="analytics-chart-legend"><span /> Daily average AQI</div>
          <div className="analytics-line-chart">
            <div className="analytics-y-labels"><span>200</span><span>150</span><span>100</span><span>50</span><span>0</span></div>
            <svg viewBox="0 0 440 100" preserveAspectRatio="none" role="img" aria-label={`AQI trend in ${city} over ${period}`}>
              {[0, 1, 2, 3, 4].map((row) => <line key={row} x1="0" x2="440" y1={row * 25} y2={row * 25} className="chart-gridline" />)}
              <polyline points={trendPoints[period]} className="analytics-polyline" />
            </svg>
          </div>
          <div className="analytics-x-labels">{(period === "24 hours" ? ["12 AM", "6 AM", "12 PM", "6 PM"] : period === "7 days" ? ["Nov 19", "Nov 21", "Nov 23", "Nov 25"] : ["Oct 27", "Nov 3", "Nov 10", "Nov 25"]).map((label) => <span key={label}>{label}</span>)}</div>
        </article>

        <article className="panel pollutant-breakdown">
          <div className="panel-heading"><div><div className="section-title">Pollutant breakdown</div><div className="section-subtitle">Current concentration and daily limit</div></div><button className="info-button" type="button" aria-label="About pollutant readings"><Info size={15} /></button></div>
          <div className="breakdown-list">
            {pollutantData.map((pollutant) => (
              <div className="breakdown-row" key={pollutant.name}>
                <div className="breakdown-label"><i style={{ backgroundColor: pollutant.color }} /><span><strong>{pollutant.name}</strong><small>{pollutant.label}</small></span></div>
                <div className="breakdown-reading"><strong>{(Number(pollutant.concentration) * cityAdjustment).toFixed(1)}</strong><small>{pollutant.unit}</small></div>
                <div className="breakdown-track"><span style={{ width: `${pollutant.progress}%`, backgroundColor: pollutant.color }} /></div>
                <span className={`breakdown-change ${pollutant.change < 0 ? "good" : "bad"}`}>{pollutant.change < 0 ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}{Math.abs(pollutant.change)}%</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="panel analytics-table-panel">
        <div className="panel-heading"><div><div className="section-title">City comparison</div><div className="section-subtitle">Compare today&apos;s average across monitored cities</div></div><span className="table-updated">Updated just now</span></div>
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>LOCATION</th><th>AVERAGE AQI</th><th>PRIMARY POLLUTANT</th><th>24H CHANGE</th><th>STATUS</th></tr></thead>
            <tbody>
              {[["New Delhi", "156", "PM2.5", "−12", "Moderate"], ["Mumbai", "84", "PM2.5", "−6", "Satisfactory"], ["Bengaluru", "72", "PM2.5", "+4", "Satisfactory"], ["Kolkata", "128", "PM2.5", "−9", "Moderate"]].map(([name, aqi, pollutant, change, status]) => (
                <tr key={name}><td><span className="city-table-pin">●</span>{name}</td><td><strong>{aqi}</strong></td><td>{pollutant}</td><td className={change.startsWith("+") ? "table-change-up" : "table-change-down"}>{change} pts</td><td><span className={`table-status ${status === "Moderate" ? "status-moderate" : "status-satisfactory"}`}>{status}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <footer className="dashboard-footer"><span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span><span>Demo dashboard · AQI values are illustrative and not for health decisions.</span></footer>
    </div>
  );
}