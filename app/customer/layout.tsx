import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Inter, Montserrat } from "next/font/google";
import { requireCustomer } from "@/lib/auth";
import { NotificationBell } from "@/components/customer/NotificationBell";
import { CustomerBottomNav } from "@/components/customer/CustomerBottomNav";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import "./design-tokens.css";
import "./customer.css";

export const instant = false;

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--tl-font-body",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--tl-font-head",
});

export const metadata: Metadata = {
  title: "PM GRAFICOS",
};

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireCustomer();

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem('pm-theme');if(t!=='light')t='dark';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
        }}
      />
      <div className={`tl-app ${inter.variable} ${montserrat.variable}`}>
      <div className="tl-backdrop" aria-hidden="true" />
      <div className="tl-grain" aria-hidden="true" />

      <header className="tl-header">
        <Link href="/customer" className="tl-brand">
          <Image
            src="/pm-graficos-logo.png"
            alt="PM GRAFICOS"
            width={1302}
            height={927}
            priority
          />
          <span className="tl-brand-name">PM GRAFICOS</span>
        </Link>

        <div className="tl-header-right">
          <ThemeToggle />
          <span className="tl-caption">CUSTOM PRINTING STUDIO</span>
          <div className="tl-bell">
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="tl-main">{children}</main>

      <CustomerBottomNav />
    </div>
    </>
  );
}
