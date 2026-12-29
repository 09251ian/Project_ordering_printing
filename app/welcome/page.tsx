import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WelcomeScreen } from "@/components/auth/WelcomeScreen";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "PM GRAFICOS",
};

export const instant = false;
export default async function WelcomePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "CUSTOMER") {
    redirect(
      session.role === "ADMIN" ? "/admin" : "/staff/ordered-items"
    );
  }

  return <WelcomeScreen />;
}
