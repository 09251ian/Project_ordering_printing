"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  ClipboardList,
  PanelsTopLeft,
} from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
};

const iconByLabel = {
  Dashboard: LayoutDashboard,
  "Manage Staff Accounts": Users,
  "Products & Fabrics": Package,
  "Ordered Items": ClipboardList,
  "Customer Home": PanelsTopLeft,
} as const;

export default function AdminNavLinks({ links }: { links: AdminNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="pg-admin-nav" aria-label="Admin navigation">
      {links.map((link) => {
        const isActive =
          pathname === link.href ||
          (link.href !== "/admin" && pathname.startsWith(`${link.href}/`));
        const Icon =
          iconByLabel[link.label as keyof typeof iconByLabel] ?? PanelsTopLeft;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            title={link.label}
            className={`pg-admin-nav-link${isActive ? " is-active" : ""}`}
          >
            <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>{link.label}</span>
            {isActive ? <span className="pg-admin-nav-indicator" aria-hidden="true" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
