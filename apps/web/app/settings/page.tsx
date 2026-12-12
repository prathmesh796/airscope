"use client";

import { useState } from "react";
import { Bell, ChevronRight, MapPin, ShieldCheck, UserRound } from "lucide-react";

export default function SettingsPage() {
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [dailySummary, setDailySummary] = useState(false);

  return (
    <div className="dashboard">
      <section className="page-intro page-intro-wide">
        <div>
          <div className="eyebrow"><span className="live-dot" /> WORKSPACE PREFERENCES</div>
          <h1>Settings</h1>
          <p>Personalize your air quality workspace and notifications.</p>
        </div>
        <span className="data-note"><span className="note-dot" /> Changes save automatically</span>
      </section>

      <section className="settings-layout">
        <nav className="settings-nav panel" aria-label="Settings sections">
          <a href="#profile" className="selected"><UserRound size={16} /> Profile <ChevronRight size={14} /></a>
          <a href="#locations"><MapPin size={16} /> Locations <ChevronRight size={14} /></a>
          <a href="#notifications"><Bell size={16} /> Notifications <ChevronRight size={14} /></a>
          <a href="#privacy"><ShieldCheck size={16} /> Privacy &amp; data <ChevronRight size={14} /></a>
        </nav>

        <div className="settings-content">
          <section className="panel settings-section" id="profile">
            <div className="settings-section-heading"><div><div className="section-title">Profile</div><div className="section-subtitle">Your personal workspace details</div></div></div>
            <div className="profile-settings-row"><div className="settings-avatar">AS</div><div><strong>Aria Sharma</strong><span>aria.sharma@example.com</span></div><button className="outline-action" type="button">Edit profile</button></div>
            <div className="settings-field-grid"><label>Display name<input value="Aria Sharma" readOnly /></label><label>Plan<input value="Free plan" readOnly /></label></div>
          </section>

          <section className="panel settings-section" id="locations">
            <div className="settings-section-heading"><div><div className="section-title">Saved locations</div><div className="section-subtitle">Choose the city shown first in your workspace</div></div><button className="outline-action" type="button"><MapPin size={14} /> Add location</button></div>
            <div className="saved-location-row"><span className="saved-location-icon"><MapPin size={16} /></span><span><strong>New Delhi</strong><small>Delhi, India · Primary location</small></span><span className="primary-location">PRIMARY</span></div>
            <div className="saved-location-row"><span className="saved-location-icon"><MapPin size={16} /></span><span><strong>Mumbai</strong><small>Maharashtra, India</small></span><button className="subtle-menu" type="button" aria-label="Mumbai location options">···</button></div>
          </section>

          <section className="panel settings-section" id="notifications">
            <div className="settings-section-heading"><div><div className="section-title">Notifications</div><div className="section-subtitle">Choose what updates you receive</div></div></div>
            <label className="preference-row"><span><strong>Air quality alerts</strong><small>Notify me when AQI rises above 150 in saved locations</small></span><input className="toggle-input" type="checkbox" checked={alertsEnabled} onChange={(event) => setAlertsEnabled(event.target.checked)} /></label>
            <label className="preference-row"><span><strong>Daily summary</strong><small>A brief morning update with your local air quality</small></span><input className="toggle-input" type="checkbox" checked={dailySummary} onChange={(event) => setDailySummary(event.target.checked)} /></label>
          </section>

          <section className="panel settings-section" id="privacy">
            <div className="settings-section-heading"><div><div className="section-title">Privacy &amp; data</div><div className="section-subtitle">Manage location and data preferences</div></div></div>
            <div className="privacy-note"><ShieldCheck size={17} /><span>Location is used only to personalize local air quality results. No precise location is collected in this demo.</span></div>
          </section>
        </div>
      </section>
      <footer className="dashboard-footer"><span>Airscope <span className="footer-dot">·</span> Understand your air, make healthier choices.</span><span>Demo dashboard · AQI values are illustrative and not for health decisions.</span></footer>
    </div>
  );
}
