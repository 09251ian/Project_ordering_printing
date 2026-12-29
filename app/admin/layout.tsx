import Link from "next/link";
import { getSession, getStaffRoles } from "@/lib/auth";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import AdminNavLinks from "@/components/admin/AdminNavLinks";
import "./admin.css";

export const instant = false;

const adminLinks = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/accounts", label: "Manage Staff Accounts" },
  { href: "/admin/products", label: "Products & Fabrics" },
  { href: "/admin/ordered-items", label: "Ordered Items" },
  { href: "/admin/customer-home", label: "Customer Home" },
];

const managerLinks = [
  { href: "/admin/ordered-items", label: "Ordered Items" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  let isManager = false;
  if (session.role === "ADMIN") {
    isManager = false;
  } else if (session.role === "STAFF") {
    const roles = await getStaffRoles(session.userId, session.role);
    if (roles.includes("MANAGER")) {
      isManager = true;
    } else {
      redirect("/staff/ordered-items");
    }
  } else {
    redirect("/customer");
  }

  const links = isManager ? managerLinks : adminLinks;

  return (
    <div className="pg-admin">
      <aside className="pg-admin-sidebar">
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
          <div className="pg-admin-topbar-heading">
            <span className="pg-admin-eyebrow">PM GRAFICOS / WORKSPACE</span>
            <strong>{isManager ? "Production overview" : "Management overview"}</strong>
          </div>
          <div className="pg-admin-user">
            <div className="pg-admin-avatar" aria-hidden="true">
              {session.name.trim().slice(0, 1).toUpperCase()}
            </div>
            <div className="pg-admin-user-copy">
              <strong>{session.name}</strong>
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
