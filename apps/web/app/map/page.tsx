"use client";

import { useMemo, useState } from "react";
import { Activity, Layers3, LocateFixed, MapPin, Minus, Plus, Wind } from "lucide-react";

const stations = [
  { name: "Connaught Place", city: "New Delhi", aqi: 138, left: 44, top: 34 },
  { name: "Hauz Khas", city: "New Delhi", aqi: 92, left: 52, top: 56 },
  { name: "Dwarka", city: "New Delhi", aqi: 168, left: 25, top: 63 },
  { name: "Anand Vihar", city: "New Delhi", aqi: 221, left: 72, top: 72 },
  { name: "Bandra West", city: "Mumbai", aqi: 76, left: 41, top: 46 },
  { name: "Andheri East", city: "Mumbai", aqi: 92, left: 57, top: 38 },
  { name: "Navi Mumbai", city: "Mumbai", aqi: 81, left: 69, top: 63 },
  { name: "Indiranagar", city: "Bengaluru", aqi: 68, left: 49, top: 40 },
  { name: "Whitefield", city: "Bengaluru", aqi: 82, left: 68, top: 55 },
  { name: "Jayanagar", city: "Bengaluru", aqi: 61, left: 36, top: 64 },
  { name: "Salt Lake", city: "Kolkata", aqi: 116, left: 64, top: 32 },
  { name: "Howrah", city: "Kolkata", aqi: 143, left: 43, top: 52 },
  { name: "New Town", city: "Kolkata", aqi: 109, left: 73, top: 63 },
];

const aqiTone = (aqi: number) => aqi <= 100 ? "good" : aqi <= 200 ? "moderate" : "poor";

export default function MapPage() {
  const [city, setCity] = useState("New Delhi");
  const [filter, setFilter] = useState("All stations");
  const [layer, setLayer] = useState("PM2.5 layer");
  const [zoom, setZoom] = useState(1);
  const [selectedStation, setSelectedStation] = useState(stations[0]);
  const cityStations = useMemo(() => stations.filter((station) => station.city === city), [city]);
  const layerValue = (aqi: number) => layer === "PM2.5 layer" ? Math.round(aqi * 0.43) : layer === "PM10 layer" ? Math.round(aqi * 0.72) : aqi;
  const visibleStations = cityStations.filter((station) => {
    if (filter === "Satisfactory") return station.aqi <= 100;
    if (filter === "Moderate") return station.aqi > 100 && station.aqi <= 200;
    if (filter === "Poor") return station.aqi > 200;
    return true;
  });
  const average = Math.round(cityStations.reduce((total, station) => total + station.aqi, 0) / cityStations.length);

  return (
    <div className="dashboard">
      <section className="page-intro page-intro-wide">
        <div>
          <div className="eyebrow"><span className="live-dot" /> AIR QUALITY INTELLIGENCE</div>
          <h1>Air quality map</h1>
          <p>Explore air quality readings from monitoring stations around the city.</p>
        </div>
        <div className="page-actions"><span className="data-note"><span className="note-dot" /> Illustrative data</span><span className="date-display">Updated just now</span></div>
      </section>

      <section className="map-toolbar panel">
        <div className="map-city-tabs" role="group" aria-label="Choose a city">
          {["New Delhi", "Mumbai", "Bengaluru", "Kolkata"].map((name) => (
            <button type="button" key={name} onClick={() => {
              const firstStation = stations.find((station) => station.city === name);
              setCity(name);
              if (firstStation) setSelectedStation(firstStation);
            }} className={city === name ? "selected" : ""} aria-pressed={city === name}>{name}</button>
          ))}
        </div>
        <label className="map-layer-select"><Layers3 size={15} /><span>{layer}</span><select aria-label="Map layer" value={layer} onChange={(event) => setLayer(event.target.value)}><option>PM2.5 layer</option><option>PM10 layer</option><option>India AQI</option></select></label>
      </section>

      <section className="map-layout" aria-label={`${city} air quality map`}>
        <div className="map-canvas panel">
          <div className="map-map-label"><MapPin size={14} /> {city}, India</div>
          <div className="map-legend"><span><i className="good" /> Satisfactory</span><span><i className="moderate" /> Moderate</span><span><i className="poor" /> Poor</span></div>
          <div className={`illustrated-map map-${city.toLowerCase().replace(" ", "-")}`} style={{ transform: `scale(${zoom})` }}>
            <div className="map-road road-one" /><div className="map-road road-two" /><div className="map-road road-three" />
            <svg className="map-river" viewBox="0 0 760 500" preserveAspectRatio="none" aria-hidden="true">
              <path d="M-20 305 C130 245 130 350 275 270 S430 190 535 250 S650 320 790 185" />
            </svg>
            <div className="map-neighborhood neighborhood-one">Central district</div>
            <div className="map-neighborhood neighborhood-two">South district</div>
            <div className="map-neighborhood neighborhood-three">West district</div>
            {visibleStations.map((station) => (
              <button
                key={station.name}
                type="button"
                aria-label={`${station.name}, ${layer} ${layerValue(station.aqi)} ${layer === "India AQI" ? "AQI" : "micrograms per cubic meter"}`}
                aria-pressed={selectedStation.name === station.name}
                className={`map-marker ${aqiTone(station.aqi)} ${selectedStation.name === station.name ? "current" : ""}`}
                style={{ left: `${station.left}%`, top: `${station.top}%` }}
                onClick={() => setSelectedStation(station)}
              >
                <span>{layerValue(station.aqi)}</span>
              </button>
            ))}
          </div>
          <div className="map-zoom-controls">
            <button type="button" aria-label="Zoom in" onClick={() => setZoom((current) => Math.min(current + 0.1, 1.4))}><Plus size={16} /></button><button type="button" aria-label="Zoom out" onClick={() => setZoom((current) => Math.max(current - 0.1, 0.9))}><Minus size={16} /></button><button type="button" aria-label="Reset map view" onClick={() => setZoom(1)}><LocateFixed size={16} /></button>
          </div>
          <div className="map-attribution">Illustrative map · Station readings are not for health decisions</div>
        </div>

        <aside className="map-stations panel">
          <div className="panel-heading"><div><div className="section-title">Monitoring stations</div><div className="section-subtitle">{cityStations.length} nearby locations</div></div><span className="station-count"><Activity size={13} /> Live</span></div>
          <div className="map-average"><div><span>City average</span><strong>{average}</strong></div><span className={`aqi-pill ${aqiTone(average)}`}>AQI · Moderate</span></div>
          <div className="map-filter-tabs" role="group" aria-label="Filter stations">
            {["All stations", "Satisfactory", "Moderate", "Poor"].map((item) => <button key={item} type="button" className={filter === item ? "selected" : ""} onClick={() => setFilter(item)} aria-pressed={filter === item}>{item}</button>)}
          </div>
          <div className="station-list">
            {visibleStations.map((station) => (
              <button type="button" className={`station-row ${selectedStation.name === station.name ? "active" : ""}`} key={station.name} onClick={() => setSelectedStation(station)}>
                <span className={`station-pin ${aqiTone(station.aqi)}`}><MapPin size={15} /></span>
                <span className="station-copy"><strong>{station.name}</strong><small>{station.city}</small></span>
                <span className={`station-aqi ${aqiTone(station.aqi)}`}>{station.aqi}<small>AQI</small></span>
              </button>
            ))}
            {visibleStations.length === 0 && <p className="station-empty">No stations match this air quality range.</p>}
          </div>
          <div className="wind-note"><Wind size={15} /><span>Light winds from the northwest may shift local readings.</span></div>
        </aside>
      </section>
      <footer className="dashboard-footer"><span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span><span>Demo dashboard · AQI values are illustrative and not for health decisions.</span></footer>
    </div>
  );
}