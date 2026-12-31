"use client";

import { useState } from "react";
import Image from "next/image";
import { dmSans, outfit, playfair } from "./authFonts";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import "./auth.css";

const AUTH_SLIDES = [
  { src: "/auth/studio.jpg", alt: "PM GRAFICOS printing studio" },
  { src: "/auth/studio.jpg", alt: "PM GRAFICOS printing studio" },
  { src: "/auth/studio.jpg", alt: "PM GRAFICOS printing studio" },
];

type AuthSliderProps = {
  initialMode?: "signin" | "signup";
};

export function AuthSlider({ initialMode = "signin" }: AuthSliderProps) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);

  return (
    <main
      className={`tl-auth tl-auth--slider ${dmSans.variable} ${outfit.variable} ${playfair.variable}`}
      data-mode={mode}
    >
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem('pm-theme');if(t!=='light')t='dark';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
        }}
      />
      <div className="tl-auth-desktop">
        <div className="tl-auth-slides" aria-hidden="true">
          {AUTH_SLIDES.map((slide, index) => (
            <div
              key={`${slide.src}-${index}`}
              className={`tl-auth-slide tl-auth-slide-${index + 1}`}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                sizes="100vw"
                preload
                fetchPriority={index === 0 ? "high" : "auto"}
              />
            </div>
          ))}
        </div>

        <div className="tl-auth-overlay" aria-hidden="true" />

        <nav className="tl-auth-navbar">
          <div className="tl-auth-brand">
            <Image
              src="/pm-graficos-logo.png"
              alt="PM GRAFICOS"
              width={1302}
              height={927}
              priority
            />
            <span className="tl-auth-brand-name">PM GRAFICOS</span>
          </div>

          <span className="tl-auth-caption">CUSTOM PRINTING STUDIO</span>
          <ThemeToggle />
        </nav>

        <section className="tl-auth-container">
          <div
            className={`tl-auth-slider ${mode === "signup" ? "is-signup" : ""}`}
            data-mode={mode}
          >
            <div className="tl-auth-forms">
              <div
                className={`tl-auth-form-panel tl-auth-form-panel--signin ${mode === "signin" ? "is-active" : ""}`}
                aria-hidden={mode !== "signin"}
                inert={mode !== "signin" ? true : undefined}
              >
                <header className="tl-auth-heading">
                  <span className="tl-auth-eyebrow">YOUR CREATIVE WORKSPACE</span>
                  <h1>
                    Welcome
                    <br />
                    <span>Back.</span>
                  </h1>
                  <p>
                    Sign in to manage your designs, printing orders, and
                    creations.
                  </p>
                </header>
                <LoginForm
                  idPrefix="signin"
                  onSwitch={() => setMode("signup")}
                />
              </div>

              <div
                className={`tl-auth-form-panel tl-auth-form-panel--signup ${mode === "signup" ? "is-active" : ""}`}
                aria-hidden={mode !== "signup"}
                inert={mode !== "signup" ? true : undefined}
              >
                <header className="tl-auth-heading">
                  <span className="tl-auth-eyebrow">
                    JOIN OUR CREATIVE COMMUNITY
                  </span>
                  <h1>
                    Create
                    <br />
                    <span>Account.</span>
                  </h1>
                  <p>
                    Start creating, customizing, and managing your own T-shirt
                    printing designs.
                  </p>
                </header>
                <RegisterForm
                  idPrefix="signup"
                  onSwitch={() => setMode("signin")}
                />
              </div>
            </div>

            <div className="tl-auth-cover">
              <div
                className={`tl-auth-cover-content tl-auth-cover-content--signup ${mode === "signin" ? "is-visible" : ""}`}
                inert={mode !== "signin" ? true : undefined}
              >
                <span className="tl-auth-eyebrow">NEW HERE?</span>
                <h2>Join PM GRAFICOS</h2>
                <p>
                  Create an account to start designing and managing your
                  printing orders.
                </p>
              </div>

              <div
                className={`tl-auth-cover-content tl-auth-cover-content--signin ${mode === "signup" ? "is-visible" : ""}`}
                inert={mode !== "signup" ? true : undefined}
              >
                <span className="tl-auth-eyebrow">WELCOME BACK</span>
                <h2>Already a member?</h2>
                <p>
                  Sign in to continue managing your designs and printing
                  orders.
                </p>
              </div>
            </div>
          </div>
        </section>

        <footer className="tl-auth-footer">
          <span>© 2026 PM GRAFICOS</span>
          <span>DESIGNED FOR CREATORS.</span>
        </footer>
      </div>

      <div className="tl-auth-mobile">
        <header className="tl-mobile-header">
          <div className="tl-mobile-brand">
            <Image
              src="/pm-graficos-logo.png"
              alt="PM GRAFICOS"
              width={1302}
              height={927}
              priority
            />
            <span className="tl-mobile-brand-name">PM GRAFICOS</span>
          </div>
          <h1 className="tl-mobile-heading">
            {mode === "signin" ? "Welcome back." : "Create account."}
          </h1>
          <p className="tl-mobile-sub">
            {mode === "signin"
              ? "Pick up where you left off — your prints are waiting."
              : "Start your custom printing journey with PM GRAFICOS."}
          </p>
        </header>

        <section className="tl-mobile-card" aria-label="Authentication">
          <div
            className="tl-mobile-switch"
            role="group"
            aria-label="Choose sign in or sign up"
            data-mode={mode}
          >
            <span className="tl-mobile-switch-thumb" aria-hidden="true" />
            <button
              type="button"
              className={mode === "signin" ? "is-active" : ""}
              aria-pressed={mode === "signin"}
              onClick={() => setMode("signin")}
            >
              Sign In
            </button>
            <button
              type="button"
              className={mode === "signup" ? "is-active" : ""}
              aria-pressed={mode === "signup"}
              onClick={() => setMode("signup")}
            >
              Sign Up
            </button>
          </div>

          <div className="tl-mobile-forms">
            <div
              className={`tl-mobile-form-panel ${mode === "signin" ? "is-active" : ""}`}
              aria-hidden={mode !== "signin"}
              inert={mode !== "signin" ? true : undefined}
            >
              <LoginForm
                idPrefix="mobile-signin"
                onSwitch={() => setMode("signup")}
              />
            </div>
            <div
              className={`tl-mobile-form-panel ${mode === "signup" ? "is-active" : ""}`}
              aria-hidden={mode !== "signup"}
              inert={mode !== "signup" ? true : undefined}
            >
              <RegisterForm
                idPrefix="mobile-signup"
                onSwitch={() => setMode("signin")}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
