"use client";

import { useState } from "react";

type City = {
  name: string;
  region: string;
  aqi: number;
  change: number;
  category: string;
  temperature: number;
  humidity: number;
  wind: number;
  pm25: number;
  pm10: number;
  no2: number;
  co: number;
};

const cities: City[] = [
  {
    name: "New Delhi",
    region: "Delhi, India",
    aqi: 156,
    change: -12,
    category: "Moderate",
    temperature: 29,
    humidity: 42,
    wind: 8.4,
    pm25: 68.2,
    pm10: 112.6,
    no2: 24.8,
    co: 0.7,
  },
  {
    name: "Mumbai",
    region: "Maharashtra, India",
    aqi: 84,
    change: -6,
    category: "Satisfactory",
    temperature: 31,
    humidity: 68,
    wind: 12.1,
    pm25: 36.4,
    pm10: 72.8,
    no2: 19.2,
    co: 0.5,
  },
  {
    name: "Bengaluru",
    region: "Karnataka, India",
    aqi: 72,
    change: 4,
    category: "Satisfactory",
    temperature: 26,
    humidity: 58,
    wind: 10.2,
    pm25: 31.7,
    pm10: 61.3,
    no2: 16.4,
    co: 0.4,
  },
  {
    name: "Kolkata",
    region: "West Bengal, India",
    aqi: 128,
    change: -9,
    category: "Moderate",
    temperature: 30,
    humidity: 71,
    wind: 6.8,
    pm25: 54.3,
    pm10: 98.6,
    no2: 21.7,
    co: 0.6,
  },
];

const hourlyValues = [62, 58, 64, 77, 88, 82, 91, 104, 98, 116, 121, 112, 137, 129, 144, 132, 156, 148, 139, 151, 136, 129, 118, 110];
const weeklyValues = [118, 126, 111, 143, 132, 156, 138];
const hours = ["12 AM", "2 AM", "4 AM", "6 AM", "8 AM", "10 AM", "12 PM", "2 PM", "4 PM", "6 PM", "8 PM", "10 PM"];
const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const nearbyLocations: Record<string, { name: string; distance: string; value: number; tone: string }[]> = {
  "New Delhi": [
    { name: "Connaught Place", distance: "2.4 km away", value: 138, tone: "amber" },
    { name: "Hauz Khas", distance: "6.8 km away", value: 125, tone: "green" },
    { name: "Dwarka", distance: "14.2 km away", value: 168, tone: "orange" },
  ],
  Mumbai: [
    { name: "Bandra West", distance: "2.4 km away", value: 76, tone: "green" },
    { name: "Andheri East", distance: "6.8 km away", value: 92, tone: "amber" },
    { name: "Navi Mumbai", distance: "14.2 km away", value: 81, tone: "green" },
  ],
  Bengaluru: [
    { name: "Indiranagar", distance: "2.4 km away", value: 68, tone: "green" },
    { name: "Whitefield", distance: "6.8 km away", value: 82, tone: "amber" },
    { name: "Jayanagar", distance: "14.2 km away", value: 61, tone: "green" },
  ],
  Kolkata: [
    { name: "Salt Lake", distance: "2.4 km away", value: 116, tone: "amber" },
    { name: "Howrah", distance: "6.8 km away", value: 143, tone: "orange" },
    { name: "New Town", distance: "14.2 km away", value: 109, tone: "green" },
  ],
};

function Icon({
  name,
  size = 18,
}: {
  name: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    map: <><path d="m3.5 6 6-2.5 5 2.5 6-2.5v14l-6 2.5-5-2.5-6 2.5z" /><path d="M9.5 3.5v14M14.5 6v14" /></>,
    chart: <><path d="M4 19.5h16" /><path d="m5 15 4-4 3 2 6-7 2 2" /><circle cx="18" cy="6" r="1" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.3 1-1.4 2.4-1.6-.6a7.5 7.5 0 0 1-1.7 1l-.3 1.7h-2.8l-.3-1.7a7.5 7.5 0 0 1-1.7-1l-1.6.6L6 16.1l1.3-1a7.5 7.5 0 0 1 0-2l-1.3-1L7.4 9.7l1.6.6a7.5 7.5 0 0 1 1.7-1l.3-1.7h2.8l.3 1.7a7.5 7.5 0 0 1 1.7 1l1.6-.6 1.4 2.4-1.3 1a7.5 7.5 0 0 1-.1 1.9Z" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4.2 4.2" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    down: <path d="m7 10 5 5 5-5" />,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4.9 9a7.5 7.5 0 0 1 12.4-2.8L20 12M4 17v-5h5" /><path d="M19.1 15a7.5 7.5 0 0 1-12.4 2.8L4 12" /></>,
    wind: <><path d="M3 8h12a3 3 0 1 0-3-3" /><path d="M2 12h17a3 3 0 1 1-3 3" /><path d="M4 16h6a2 2 0 1 1-2 2" /></>,
    droplets: <><path d="M12 3c-3 4.1-6 7.1-6 10a6 6 0 0 0 12 0c0-2.9-3-5.9-6-10Z" /><path d="M9 14a3 3 0 0 0 3 3" /></>,
    thermometer: <><path d="M14 14.8V5a3 3 0 0 0-6 0v9.8a5 5 0 1 0 6 0Z" /><path d="M11 12v6" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    cloud: <path d="M7 18h10a4 4 0 0 0 .4-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z" />,
  };

  return <svg {...common}>{paths[name] ?? paths.grid}</svg>;
}

function AirscopeMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path d="M25.5 5.5C16 5.3 8 8 7.2 16c-.5 5.1 3.5 8.5 8.2 7.7 8-1.3 10.2-9.2 10.1-18.2Z" fill="currentColor" />
        <path d="M6 26c3.4-6.1 8.5-10.2 15.5-14" stroke="#183b32" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function AqiRing({ value }: { value: number }) {
  const circumference = 2 * Math.PI * 54;
  const progress = Math.min(value / 300, 1);
  return (
    <svg className="aqi-ring" viewBox="0 0 132 132" role="img" aria-label={`AQI ${value}`}>
      <circle cx="66" cy="66" r="54" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="8" />
      <circle
        cx="66"
        cy="66"
        r="54"
        fill="none"
        stroke="#c7ed98"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${circumference * progress} ${circumference}`}
        transform="rotate(-90 66 66)"
      />
      <text x="66" y="63" textAnchor="middle" className="ring-value">{value}</text>
      <text x="66" y="82" textAnchor="middle" className="ring-caption">INDIA AQI</text>
    </svg>
  );
}

function ForecastChart({
  values,
  labels,
}: {
  values: number[];
  labels: string[];
}) {
  const width = 720;
  const height = 190;
  const left = 5;
  const right = 5;
  const top = 14;
  const bottom = 16;
  const min = 0;
  const max = 200;
  const points = values.map((value, index) => {
    const x = left + (index / (values.length - 1)) * (width - left - right);
    const y = top + ((max - value) / (max - min)) * (height - top - bottom);
    return [x, y] as const;
  });
  const line = points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  const area = `${line} L ${width - right} ${height - bottom} L ${left} ${height - bottom} Z`;
  return (
    <div className="chart-wrap">
      <div className="chart-y-labels" aria-hidden="true">
        <span>200</span><span>150</span><span>100</span><span>50</span><span>0</span>
      </div>
      <svg className="forecast-chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="AQI forecast trend chart">
        <defs>
          <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#83bd8c" stopOpacity=".25" />
            <stop offset="100%" stopColor="#83bd8c" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((lineIndex) => {
          const y = top + (lineIndex / 4) * (height - top - bottom);
          return <line key={lineIndex} x1={left} x2={width - right} y1={y} y2={y} className="chart-gridline" />;
        })}
        <path d={area} fill="url(#chartFill)" />
        <path d={line} className="chart-line" />
        <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="4.5" className="chart-dot" />
      </svg>
      <div className="chart-x-labels" aria-hidden="true">
        {labels.map((label, index) => (
          <span key={label} style={{ left: `${(index / (labels.length - 1)) * 100}%` }}>{label}</span>
        ))}
      </div>
      <div className="chart-model-tag"><span /> Forecast model</div>
    </div>
  );
}

function PollutantBar({
  label,
  value,
  unit,
  percent,
  color,
  status,
}: {
  label: string;
  value: string;
  unit: string;
  percent: number;
  color: string;
  status: string;
}) {
  return (
    <div className="pollutant-row">
      <div className="pollutant-heading">
        <span className="pollutant-name"><i style={{ backgroundColor: color }} />{label}</span>
        <span className="pollutant-reading">{value} <small>{unit}</small></span>
      </div>
      <div className="pollutant-track"><span style={{ width: `${percent}%`, backgroundColor: color }} /></div>
      <span className={`pollutant-status ${status.toLowerCase()}`}>{status}</span>
    </div>
  );
}

export default function Home() {
  const [selectedCity, setSelectedCity] = useState(cities[0]);
  const [timeRange, setTimeRange] = useState<"24h" | "7d">("24h");
  const [activeNav, setActiveNav] = useState("Overview");
  const [updated, setUpdated] = useState("2 min ago");
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const forecastValues = (timeRange === "24h" ? hourlyValues : weeklyValues)
    .map((value) => Math.round(value * selectedCity.aqi / cities[0].aqi));
  const forecastLabels = timeRange === "24h" ? hours : weekDays;
  const pollutantStatus = (percent: number) => percent > 70 ? "High" : percent > 40 ? "Moderate" : "Low";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Airscope home">
          <AirscopeMark />
          <span>airscope<span className="brand-period">.</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {[
            ["Overview", "grid"],
            ["Air quality map", "map"],
            ["Forecasts", "chart"],
            ["Analytics", "layers"],
          ].map(([label, icon]) => (
            <button
              className={`nav-item ${activeNav === label ? "active" : ""}`}
              key={label}
              onClick={() => setActiveNav(label)}
              type="button"
            >
              <Icon name={icon} size={17} />
              <span>{label}</span>
              {label === "Forecasts" && <span className="nav-new">NEW</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Icon name="sun" size={17} /></span>
            <p>Small steps,<br /><strong>cleaner air.</strong></p>
            <span className="tip-decoration">✳</span>
          </div>
          <button
            className={`nav-item settings-link ${activeNav === "Settings" ? "active" : ""}`}
            onClick={() => setActiveNav("Settings")}
            type="button"
          >
            <Icon name="settings" size={17} /><span>Settings</span>
          </button>
          <div className="profile">
            <div className="avatar">AS</div>
            <div className="profile-copy"><strong>Aria Sharma</strong><span>Free plan</span></div>
            <button className="icon-button profile-menu" type="button" aria-label="Profile options"><Icon name="down" size={15} /></button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <label className="search-box">
              <Icon name="search" size={17} />
              <input aria-label="Search locations" placeholder="Search anything..." />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button notification-button" type="button" aria-label="Notifications">
              <Icon name="bell" size={18} /><span className="notification-dot" />
            </button>
            <div className="top-avatar">AS</div>
          </div>
        </header>

        <div className="dashboard">
          <section className="page-intro">
            <div>
              <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
              <h1>Good morning, Aria <span className="wave">✳</span></h1>
              <p>Here&apos;s your air quality briefing for today.</p>
            </div>
            <div className="intro-meta">
              <span className="data-note"><span className="note-dot" /> Illustrative data</span>
              <span className="date-display">Wednesday, 25 November 2026</span>
            </div>
          </section>

          <section className="primary-grid" aria-label="Current air quality and forecast">
            <article className="aqi-card">
              <div className="aqi-card-top">
                <div>
                  <div className="card-overline">CURRENT AIR QUALITY</div>
                  <button
                    className="city-select"
                    type="button"
                    onClick={() => setCityMenuOpen(!cityMenuOpen)}
                    aria-expanded={cityMenuOpen}
                  >
                    <Icon name="pin" size={16} />
                    <span>{selectedCity.name}</span>
                    <Icon name="down" size={14} />
                  </button>
                  <div className="city-region">{selectedCity.region}</div>
                </div>
                <button className="card-more" type="button" aria-label="More air quality options">···</button>
                {cityMenuOpen && (
                  <div className="city-menu" role="listbox" aria-label="Choose a city">
                    {cities.map((city) => (
                      <button
                        key={city.name}
                        type="button"
                        role="option"
                        aria-selected={selectedCity.name === city.name}
                        onClick={() => {
                          setSelectedCity(city);
                          setCityMenuOpen(false);
                        }}
                      >
                        <span>{city.name}</span><small>AQI {city.aqi}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="aqi-main">
                <div className="aqi-copy">
                  <span className="aqi-label">Air Quality Index</span>
                  <div className="aqi-category">{selectedCity.category}</div>
                  <div className="aqi-change"><Icon name="arrow" size={13} /> {Math.abs(selectedCity.change)} pts <span>vs. yesterday</span></div>
                </div>
                <AqiRing value={selectedCity.aqi} />
              </div>

              <div className="aqi-divider" />
              <div className="health-note">
                <span className="health-icon"><Icon name="sun" size={16} /></span>
                <span>
                  <strong>{selectedCity.aqi > 100 ? "Take it a little easier outdoors." : "It’s a good day to be outside."}</strong>
                  <small>{selectedCity.aqi > 100 ? "Sensitive groups may want to limit prolonged exertion." : "Enjoy outdoor activities as usual."}</small>
                </span>
                <Icon name="chevron" size={16} />
              </div>
            </article>

            <article className="panel forecast-panel">
              <div className="panel-heading">
                <div>
                  <div className="section-title">AQI forecast</div>
                  <div className="section-subtitle">A look at how your air will change</div>
                </div>
                <div className="segmented-control" role="group" aria-label="Forecast time range">
                  <button className={timeRange === "24h" ? "selected" : ""} onClick={() => setTimeRange("24h")} type="button" aria-pressed={timeRange === "24h"}>24 hours</button>
                  <button className={timeRange === "7d" ? "selected" : ""} onClick={() => setTimeRange("7d")} type="button" aria-pressed={timeRange === "7d"}>7 days</button>
                </div>
              </div>
              <div className="chart-legend"><span className="legend-line" /> Predicted AQI <span className="legend-muted">·</span> <span>Updated {updated}</span></div>
              <ForecastChart values={forecastValues} labels={forecastLabels} />
              <div className="forecast-footer">
                <span><span className="forecast-dot" /> Peak expected at <strong>4:00 PM</strong></span>
                <button type="button" onClick={() => setActiveNav("Forecasts")}>View full forecast <Icon name="chevron" size={14} /></button>
              </div>
            </article>
          </section>

          <section className="metric-grid" aria-label="Weather conditions">
            <article className="metric-card">
              <div className="metric-top"><span className="metric-icon temp"><Icon name="thermometer" size={17} /></span><span className="metric-name">Temperature</span><span className="metric-arrow"><Icon name="arrow" size={13} /></span></div>
              <div className="metric-value">{selectedCity.temperature}<span>°C</span></div>
              <div className="metric-foot"><span>Feels like {selectedCity.temperature + 2}°C</span><span className="mini-sparkline temp-line">⌁</span></div>
            </article>
            <article className="metric-card">
              <div className="metric-top"><span className="metric-icon humidity"><Icon name="droplets" size={17} /></span><span className="metric-name">Humidity</span><span className="metric-arrow"><Icon name="arrow" size={13} /></span></div>
              <div className="metric-value">{selectedCity.humidity}<span>%</span></div>
              <div className="metric-foot"><span>{selectedCity.humidity > 60 ? "A little humid" : "Comfortable levels"}</span><span className="mini-sparkline humidity-line">⌁</span></div>
            </article>
            <article className="metric-card">
              <div className="metric-top"><span className="metric-icon wind"><Icon name="wind" size={17} /></span><span className="metric-name">Wind speed</span><span className="metric-arrow"><Icon name="arrow" size={13} /></span></div>
              <div className="metric-value">{selectedCity.wind}<span> <small>km/h</small></span></div>
              <div className="metric-foot"><span>From the northwest</span><span className="mini-sparkline wind-line">⌁</span></div>
            </article>
            <article className="metric-card source-card">
              <div className="source-card-top"><span className="source-icon"><Icon name="check" size={15} /></span><span>DATA SOURCES</span><span className="source-live"><i /> DEMO</span></div>
              <div className="source-count">12 <span>monitoring stations</span></div>
              <div className="source-bottom"><span>Across {selectedCity.name}</span><button type="button" aria-label="Refresh data" onClick={() => setUpdated("just now")}><Icon name="refresh" size={14} /> Refresh</button></div>
            </article>
          </section>

          <section className="details-grid" aria-label="Air quality details">
            <article className="panel pollutant-panel">
              <div className="panel-heading">
                <div><div className="section-title">Pollutant levels</div><div className="section-subtitle">Concentration in the air right now</div></div>
                <button className="subtle-menu" type="button" aria-label="Pollutant options">···</button>
              </div>
              <div className="pollutant-list">
                <PollutantBar label="PM2.5" value={selectedCity.pm25.toFixed(1)} unit="µg/m³" percent={Math.min(selectedCity.pm25 / 100 * 100, 100)} color="#ed9c70" status={pollutantStatus(selectedCity.pm25 / 100 * 100)} />
                <PollutantBar label="PM10" value={selectedCity.pm10.toFixed(1)} unit="µg/m³" percent={Math.min(selectedCity.pm10 / 200 * 100, 100)} color="#e8bd66" status={pollutantStatus(selectedCity.pm10 / 200 * 100)} />
                <PollutantBar label="NO₂" value={selectedCity.no2.toFixed(1)} unit="µg/m³" percent={Math.min(selectedCity.no2 / 80 * 100, 100)} color="#7ab5ab" status={pollutantStatus(selectedCity.no2 / 80 * 100)} />
                <PollutantBar label="CO" value={selectedCity.co.toFixed(1)} unit="mg/m³" percent={Math.min(selectedCity.co / 10 * 100, 100)} color="#8796c9" status={pollutantStatus(selectedCity.co / 10 * 100)} />
              </div>
              <button className="text-link" type="button" onClick={() => setActiveNav("Analytics")}>Explore pollutant analytics <Icon name="chevron" size={14} /></button>
            </article>

            <article className="panel outlook-panel">
              <div className="panel-heading">
                <div><div className="section-title">Today&apos;s outlook</div><div className="section-subtitle">What to expect in your area</div></div>
                <span className="outlook-badge">● Stable</span>
              </div>
              <div className="outlook-chart">
                <div className="outlook-chart-labels"><span>200</span><span>100</span><span>0</span></div>
                <svg viewBox="0 0 320 105" preserveAspectRatio="none" role="img" aria-label="AQI throughout the day">
                  <defs><linearGradient id="outlookFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#a5c9a0" stopOpacity=".3" /><stop offset="100%" stopColor="#a5c9a0" stopOpacity="0" /></linearGradient></defs>
                  <path d="M0 68 C28 65 34 37 62 44 S103 70 128 52 S170 44 194 51 S232 24 257 34 S294 47 320 25 V105 H0Z" fill="url(#outlookFill)" />
                  <path d="M0 68 C28 65 34 37 62 44 S103 70 128 52 S170 44 194 51 S232 24 257 34 S294 47 320 25" className="outlook-line" />
                  <circle cx="257" cy="34" r="4" fill="#699b71" stroke="#fff" strokeWidth="2" />
                </svg>
              </div>
              <div className="outlook-times"><span>6 AM</span><span>9 AM</span><span>12 PM</span><span>3 PM</span><span>6 PM</span></div>
              <div className="outlook-insight"><span className="insight-icon"><Icon name="sun" size={15} /></span><span>Air quality is expected to <strong>improve after 6 PM</strong> as winds pick up.</span></div>
            </article>

            <article className="panel nearby-panel">
              <div className="panel-heading">
                <div><div className="section-title">Nearby locations</div><div className="section-subtitle">Air quality around you</div></div>
                <button className="icon-button add-location" type="button" aria-label="Add location"><Icon name="plus" size={16} /></button>
              </div>
              <div className="nearby-list">
                {nearbyLocations[selectedCity.name].map((place) => (
                  <button className="nearby-row" key={place.name} type="button">
                    <span className={`nearby-marker ${place.tone}`}><Icon name="pin" size={15} /></span>
                    <span className="nearby-name"><strong>{place.name}</strong><small>{place.distance}</small></span>
                    <span className={`nearby-aqi ${place.tone}`}><strong>{place.value}</strong><small>AQI</small></span>
                    <Icon name="chevron" size={15} />
                  </button>
                ))}
              </div>
              <button className="text-link" type="button" onClick={() => setActiveNav("Air quality map")}>Open air quality map <Icon name="chevron" size={14} /></button>
            </article>
          </section>

          <footer className="dashboard-footer">
            <span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span>
            <span>Demo dashboard · AQI values are illustrative and not for health decisions.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
