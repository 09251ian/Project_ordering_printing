import { getSession, getStaffRoles } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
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
    <AdminShell links={links} isManager={isManager} name={session.name}>
      {children}
    </AdminShell>
  );
}
