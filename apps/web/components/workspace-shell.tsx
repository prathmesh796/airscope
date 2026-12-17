"use client";

import {
  Bell,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  Grid2X2,
  Layers3,
  Map,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AirQualityProvider } from "@/lib/air-quality-context";

const workspaceLinks = [
  { label: "Overview", href: "/", icon: Grid2X2 },
  { label: "Air quality map", href: "/map", icon: Map },
  { label: "Forecasts", href: "/forecasts", icon: ChartNoAxesCombined, isNew: true },
  { label: "Analytics", href: "/analytics", icon: Layers3 },
];

const routeLabels: Record<string, string> = {
  "/": "Overview",
  "/map": "Air quality map",
  "/forecasts": "Forecasts",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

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

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const activeLabel = routeLabels[pathname] ?? "Workspace";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Airscope home">
          <AirscopeMark />
          <span>airscope<span className="brand-period">.</span></span>
        </Link>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {workspaceLinks.map(({ label, href, icon: Icon, isNew }) => (
            <Link
              aria-current={pathname === href ? "page" : undefined}
              className={`nav-item ${pathname === href ? "active" : ""}`}
              href={href}
              key={href}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{label}</span>
              {isNew && <span className="nav-new">NEW</span>}
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Sun size={17} aria-hidden="true" /></span>
            <p>Small steps,<br /><strong>cleaner air.</strong></p>
            <span className="tip-decoration">✳</span>
          </div>
          <Link
            aria-current={pathname === "/settings" ? "page" : undefined}
            className={`nav-item settings-link ${pathname === "/settings" ? "active" : ""}`}
            href="/settings"
          >
            <Settings size={17} aria-hidden="true" /><span>Settings</span>
          </Link>
          <div className="profile">
            <div className="avatar">AS</div>
            <div className="profile-copy"><strong>Aria Sharma</strong><span>Free plan</span></div>
            <button className="icon-button profile-menu" type="button" aria-label="Profile options"><ChevronDown size={15} /></button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} aria-hidden="true" /><strong>{activeLabel}</strong></div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} aria-hidden="true" />
              <input aria-label="Search locations" placeholder="Search anything..." />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button notification-button" type="button" aria-label="Notifications">
              <Bell size={18} /><span className="notification-dot" />
            </button>
            <div className="top-avatar">AS</div>
          </div>
        </header>
        <AirQualityProvider>{children}</AirQualityProvider>
      </main>
    </div>
  );
}
