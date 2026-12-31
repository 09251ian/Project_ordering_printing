"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ShowcaseItem } from "@/lib/showcase";
import "./showcase3d.css";

export function ShowcaseCarousel3D({
  items,
  categoryName,
  onViewDetails,
}: {
  items: ShowcaseItem[];
  categoryName: string;
  onViewDetails: (item: ShowcaseItem) => void;
}) {
  const validItems = items.filter((item) => item.image);
  const n = validItems.length;
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [pulseIndex, setPulseIndex] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  const hoverRef = useRef(false);
  const interactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [interacting, setInteracting] = useState(false);

  const pointerStartRef = useRef<{
    x: number;
    rotation: number;
    moved: boolean;
    pointerId: number;
    captured: boolean;
  } | null>(null);
  const rotationRef = useRef(0);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    rotationRef.current = rotation;
  }, [rotation]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (active >= n) setActive(0);
  }, [n, active]);

  useEffect(() => {
    if (selected === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);

  useEffect(() => {
    if (selected === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDetail();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const step = n > 0 ? 360 / n : 0;

  function markInteract() {
    setInteracting(true);
    if (interactTimerRef.current) clearTimeout(interactTimerRef.current);
    interactTimerRef.current = setTimeout(() => setInteracting(false), 8000);
  }

  function snapToRotation(rot: number) {
    if (n === 0 || step === 0) return { index: 0, rotation: 0 };
    const raw = -rot / step;
    let index = Math.round(raw);
    index = ((index % n) + n) % n;
    return { index, rotation: -index * step };
  }

  function openDetail(index: number) {
    if (n === 0) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setClosing(false);
    setSelected(index);
    setActive(index);
    const snapped = -index * step;
    setRotation(snapped);
    rotationRef.current = snapped;
    setPulseIndex(index);
    markInteract();
    if (typeof window !== "undefined") {
      window.setTimeout(() => setPulseIndex(null), 600);
    }
  }

  function closeDetail() {
    if (closing || selected === null) return;
    setClosing(true);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setSelected(null);
      setClosing(false);
      closeTimerRef.current = null;
    }, 420);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    pointerStartRef.current = {
      x: event.clientX,
      rotation: rotationRef.current,
      moved: false,
      pointerId: event.pointerId,
      captured: false,
    };
    suppressClickRef.current = false;
    markInteract();
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = pointerStartRef.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (!start.moved && Math.abs(dx) > 6) {
      start.moved = true;
      suppressClickRef.current = true;
      setDragging(true);
      try {
        event.currentTarget.setPointerCapture(start.pointerId);
        start.captured = true;
      } catch {
        // ignore
      }
    }
    if (start.moved) {
      const newRotation = start.rotation + dx * 0.45;
      rotationRef.current = newRotation;
      setRotation(newRotation);
    }
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    const wasDragging = !!start?.moved;
    if (wasDragging) setDragging(false);
    if (start?.captured) {
      try {
        event.currentTarget.releasePointerCapture(start.pointerId);
      } catch {
        // ignore
      }
    }
    if (start && start.moved) {
      const { index, rotation: snapped } = snapToRotation(rotationRef.current);
      rotationRef.current = snapped;
      setRotation(snapped);
      setActive(index);
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 300);
    } else {
      suppressClickRef.current = false;
    }
  }

  function handlePointerCancel(event?: React.PointerEvent<HTMLDivElement>) {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    setDragging(false);
    if (start?.captured && event) {
      try {
        event.currentTarget.releasePointerCapture(start.pointerId);
      } catch {
        // ignore
      }
    }
    suppressClickRef.current = false;
  }

  function handleItemClick(index: number) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    openDetail(index);
  }

  // Auto-rotate
  useEffect(() => {
    if (reducedMotion || n < 2 || selected !== null) return;
    const timer = setInterval(() => {
      if (hoverRef.current || interacting || dragging) return;
      setActive((prev) => {
        const next = (prev + 1) % n;
        const snapped = -next * step;
        setRotation(snapped);
        rotationRef.current = snapped;
        return next;
      });
    }, 4200);
    return () => clearInterval(timer);
  }, [reducedMotion, n, interacting, dragging, step, selected]);

  useEffect(() => {
    return () => {
      if (interactTimerRef.current) clearTimeout(interactTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  if (n === 0) return null;

  const selectedItem = selected !== null ? validItems[selected] : null;
  const offset = step > 0 ? -rotation / step : 0;
  const activeIndex =
    n > 0 ? ((Math.round(offset) % n) + n) % n : 0;

  return (
    <div className="tl3d-root">
      <div
        className={`tl3d-stage-wrap ${dragging ? "is-dragging" : ""}`}
        onMouseEnter={() => (hoverRef.current = true)}
        onMouseLeave={() => (hoverRef.current = false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{ touchAction: "pan-y" }}
      >
        <div className="tl3d-stage">
          {validItems.map((item, index) => {
            let delta = index - offset;
            delta = ((delta % n) + n) % n;
            if (delta > n / 2) delta -= n;
            const absD = Math.abs(delta);
            const scale = Math.max(
              0.68,
              1 - absD * 0.12 + (absD < 0.5 ? 0.06 : 0)
            );
            const opacity = Math.max(0.28, 1 - absD * 0.24);
            const zIndex = Math.round(10 - absD * 2);
            return (
              <button
                type="button"
                key={item.id}
                className={`tl3d-item ${index === activeIndex ? "is-active" : ""} ${
                  index === pulseIndex ? "is-pulsing" : ""
                } ${index === selected ? "is-selected" : ""}`}
                style={{
                  transform: `translate(-50%, -50%) translate3d(calc(var(--tl3d-xstep, 170px) * ${delta}), 0, calc(var(--tl3d-zstep, 130px) * ${-absD})) scale(${scale})`,
                  opacity,
                  zIndex,
                }}
                onClick={() => handleItemClick(index)}
                aria-label={`View ${item.name}`}
                aria-pressed={index === selected}
                draggable={false}
              >
                <span className="tl3d-card">
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={880}
                    height={1184}
                    sizes="(max-width: 600px) 40vw, (max-width: 900px) 30vw, 240px"
                    className="tl3d-img"
                    draggable={false}
                  />
                </span>
              </button>
            );
          })}
        </div>

        
      </div>

      <p className="tl3d-info-hint">
        Drag to rotate. Click a product to see its details.
      </p>

      {selectedItem ? (
        <div
          className={`tl3d-focus ${closing ? "is-closing" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedItem.name} product details`}
          onClick={closeDetail}
        >
          <div className="tl3d-focus-top">
            <span className="tl3d-focus-brand">
              PM GRAFICOS <i>·</i> SHOWCASE
            </span>
            <button
              type="button"
              className="tl3d-focus-close"
              onClick={(event) => {
                event.stopPropagation();
                closeDetail();
              }}
              aria-label="Close details"
            >
              ✕
            </button>
          </div>

          <div className="tl3d-focus-inner" key={selected}>
            <div className="tl3d-focus-grid">
              <section
                className="tl3d-focus-panel"
                aria-live="polite"
                onClick={(event) => event.stopPropagation()}
              >
                <div>
                  <span className="tl3d-eyebrow">
                    {categoryName.toUpperCase()} · N°{" "}
                    {String((selected ?? 0) + 1).padStart(2, "0")}
                  </span>
                  <h2 className="tl3d-focus-title">{selectedItem.name}</h2>
                  <p className="tl3d-focus-sub">{selectedItem.description}</p>
                </div>

                <div className="tl3d-focus-section">
                  <h3>Product information</h3>
                  <div className="tl3d-focus-rows">
                    <div className="tl3d-focus-row">
                      <span>Fabric / GSM</span>
                      <b>{selectedItem.fabric}</b>
                    </div>
                    <div className="tl3d-focus-row">
                      <span>Print method</span>
                      <b>{selectedItem.print}</b>
                    </div>
                    <div className="tl3d-focus-row">
                      <span>Placement</span>
                      <b>{selectedItem.placement}</b>
                    </div>
                    <div className="tl3d-focus-row">
                      <span>Colorway</span>
                      <b>{selectedItem.colorway}</b>
                    </div>
                  </div>
                </div>

              </section>

              <section
                className="tl3d-focus-stage"
                aria-label={`Product preview for ${selectedItem.name}`}
              >
                <div className="tl3d-focus-illum">
                  <Image
                    src={selectedItem.image}
                    alt={selectedItem.name}
                    width={880}
                    height={1184}
                    sizes="(max-width: 860px) 90vw, 420px"
                    className="tl3d-focus-img"
                  />
                </div>
                <div className="tl3d-focus-caption">
                  <strong>{selectedItem.name}</strong>
                  <small>{categoryName}</small>
                </div>
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
