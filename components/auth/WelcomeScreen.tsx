"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dmSans, outfit, playfair } from "./authFonts";
import "./auth.css";

type WelcomePhone = {
  src: string;
  title: string;
  meta: string;
};

const LEFT_PHONES: WelcomePhone[] = [
  { src: "/showcase/tshirt-02.jpg", title: "Custom Tee", meta: "Front print" },
  { src: "/showcase/shorts-02.jpg", title: "Everyday Shorts", meta: "New drop" },
];

const CENTER_PHONES: WelcomePhone[] = [
  { src: "/showcase/hoodie-04.jpg", title: "Grid Hoodie", meta: "Back print" },
  { src: "/showcase/polo-03.jpg", title: "Club Polo", meta: "Embroidered" },
];

const RIGHT_PHONES: WelcomePhone[] = [
  { src: "/showcase/jacket-03.jpg", title: "Statement Jacket", meta: "Custom design" },
  { src: "/showcase/tshirt-05.jpg", title: "Graphic Tee", meta: "Best seller" },
];

function PhoneCard({ phone, priority }: { phone: WelcomePhone; priority: boolean }) {
  return (
    <div className="tl-welcome-phone">
      <div className="tl-welcome-phone-screen">
        <div className="tl-welcome-phone-top">
          <span className="tl-welcome-phone-dot" />
          PM GRAFICOS
        </div>
        <div className="tl-welcome-phone-media">
          <Image
            src={phone.src}
            alt=""
            fill
            sizes="180px"
            priority={priority}
          />
        </div>
        <div className="tl-welcome-phone-info">
          <span className="tl-welcome-phone-title">{phone.title}</span>
          <span className="tl-welcome-phone-meta">{phone.meta}</span>
        </div>
      </div>
    </div>
  );
}

export function WelcomeScreen() {
  const router = useRouter();

  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      router.replace("/customer");
    }
  }, [router]);

  return (
    <main
      className={`tl-welcome ${dmSans.variable} ${outfit.variable} ${playfair.variable}`}
    >
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem('pm-theme');if(t!=='light')t='dark';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
        }}
      />
      <div className="tl-welcome-collage" aria-hidden="true">
        <div className="tl-welcome-column tl-welcome-col-left">
          {LEFT_PHONES.map((phone, index) => (
            <PhoneCard key={phone.src} phone={phone} priority={index === 0} />
          ))}
        </div>
        <div className="tl-welcome-column tl-welcome-col-center">
          {CENTER_PHONES.map((phone, index) => (
            <PhoneCard key={phone.src} phone={phone} priority={index === 0} />
          ))}
        </div>
        <div className="tl-welcome-column tl-welcome-col-right">
          {RIGHT_PHONES.map((phone) => (
            <PhoneCard key={phone.src} phone={phone} priority={false} />
          ))}
        </div>
      </div>

      <div className="tl-welcome-shade" aria-hidden="true" />

      <div className="tl-welcome-content">
        <h1 className="tl-welcome-title">Your ideas. Ready to print.</h1>
        <p className="tl-welcome-text">
          Custom shirts, hoodies, polos, and jackets — designed with you and
          printed by PM GRAFICOS.
        </p>
        <Link href="/customer" className="tl-welcome-cta">
          Get Started
        </Link>
      </div>
    </main>
  );
}
