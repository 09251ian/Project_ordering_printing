"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import AdminNavLinks from "@/components/admin/AdminNavLinks";
import type { AdminNavItem } from "@/components/admin/AdminNavLinks";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

export default function AdminShell({
  links,
  isManager,
  name,
  children,
}: {
  links: AdminNavItem[];
  isManager: boolean;
  name: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("pg-admin-sidebar-collapsed") === "1") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCollapsed(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("pg-admin-sidebar-collapsed", collapsed ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  const toggle = () => setCollapsed((value) => !value);

  return (
    <div className={`pg-admin${collapsed ? " is-collapsed" : ""}`}>
      <aside className="pg-admin-sidebar" aria-label="Admin sidebar">
        <Link href="/admin" className="pg-admin-brand" aria-label="PM GRAFICOS Admin home">
          <span className="pg-admin-brand-mark">PM</span>
          <span className="pg-admin-brand-copy">
            <strong>PM GRAFICOS</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <div className="pg-admin-sidebar-label">WORKSPACE</div>
        <AdminNavLinks links={links} />

        <div className="pg-admin-sidebar-footer">
          <span className="pg-admin-footer-dot" />
          <span>{isManager ? "MANAGER ACCESS" : "ADMIN WORKSPACE"}</span>
        </div>
      </aside>

      <div className="pg-admin-main">
        <header className="pg-admin-topbar">
          <button
            type="button"
            className="pg-admin-collapse-btn"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={toggle}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>

          <div className="pg-admin-topbar-heading">
            <span className="pg-admin-eyebrow">PM GRAFICOS / WORKSPACE</span>
            <strong>{isManager ? "Production overview" : "Management overview"}</strong>
          </div>

          <div className="pg-admin-user">
            <div className="pg-admin-avatar" aria-hidden="true">
              {name.trim().slice(0, 1).toUpperCase()}
            </div>
            <div className="pg-admin-user-copy">
              <strong>{name}</strong>
              <span>{isManager ? "MANAGER" : "ADMIN"}</span>
            </div>
            <form action={logout}>
              <button type="submit" className="pg-admin-logout">
                Log out
              </button>
            </form>
          </div>
        </header>

        <main className="pg-admin-content">{children}</main>
      </div>
    </div>
  );
}
