"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ShowcaseCategory, ShowcaseItem } from "@/lib/showcase";

function ShowcaseDetail({
  item,
  categoryName,
  onClose,
}: {
  item: ShowcaseItem;
  categoryName: string;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const details = [
    { label: "Category", value: categoryName },
    { label: "Fabric / GSM", value: item.fabric },
    { label: "Print method", value: item.print },
    { label: "Placement", value: item.placement },
    { label: "Colorway", value: item.colorway },
  ];

  return (
    <div
      className="tl-detail-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} showcase details`}
      onClick={onClose}
    >
      <div className="tl-detail" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="tl-detail-close"
          onClick={onClose}
          aria-label="Close details"
        >
          ✕
        </button>

        <div className="tl-detail-media">
          <Image
            src={item.image}
            alt={item.name}
            width={880}
            height={1184}
            sizes="(max-width: 860px) 90vw, 420px"
            className="tl-detail-image"
          />
          <span className="tl-detail-status">Finished showcase piece</span>
        </div>

        <div className="tl-detail-body">
          <span className="tl-eyebrow">SHOWCASE PREVIEW</span>
          <h2>{item.name}</h2>
          <p className="tl-detail-desc">{item.description}</p>

          <dl className="tl-detail-list">
            {details.map((detail) => (
              <div key={detail.label} className="tl-detail-row">
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>

          <p className="tl-detail-note">
            View only. Showcase pieces are finished studio creations for
            inspiration. They are not orders and cannot be purchased.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ShowcaseCollections({
  categories,
}: {
  categories: ShowcaseCategory[];
}) {
  const carouselRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dragStates = useRef<
    Record<
      string,
      { startX: number; scrollLeft: number; dragging: boolean; moved: boolean }
    >
  >({});
  const [active, setActive] = useState<{
    item: ShowcaseItem;
    categoryName: string;
  } | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 601px)");
    const resetOnDesktop = () => {
      if (desktop.matches) setActiveCategory("all");
    };
    resetOnDesktop();
    desktop.addEventListener("change", resetOnDesktop);
    return () => desktop.removeEventListener("change", resetOnDesktop);
  }, []);

  const visibleCategories =
    activeCategory === "all"
      ? categories
      : categories.filter((category) => category.id === activeCategory);

  function scrollCarousel(categoryId: string, direction: number) {
    const carousel = carouselRefs.current[categoryId];
    if (!carousel) return;
    carousel.scrollBy({
      left: direction * carousel.clientWidth * 0.75,
      behavior: "smooth",
    });
  }

  function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
    categoryId: string
  ) {
    const carousel = carouselRefs.current[categoryId];
    if (!carousel || event.pointerType === "touch") return;

    dragStates.current[categoryId] = {
      startX: event.clientX,
      scrollLeft: carousel.scrollLeft,
      dragging: true,
      moved: false,
    };

    carousel.classList.add("is-dragging");
    carousel.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLDivElement>,
    categoryId: string
  ) {
    const carousel = carouselRefs.current[categoryId];
    const state = dragStates.current[categoryId];
    if (!carousel || !state?.dragging) return;

    if (Math.abs(event.clientX - state.startX) > 8) state.moved = true;
    carousel.scrollLeft = state.scrollLeft - (event.clientX - state.startX);
  }

  function handlePointerUp(categoryId: string) {
    const carousel = carouselRefs.current[categoryId];
    if (!carousel) return;
    const state = dragStates.current[categoryId];
    dragStates.current[categoryId] = {
      startX: 0,
      scrollLeft: 0,
      dragging: false,
      moved: state?.moved ?? false,
    };
    carousel.classList.remove("is-dragging");
  }

  return (
    <>
      <div className="tl-mobile-filters" role="group" aria-label="Showcase categories">
        <button
          type="button"
          className={`tl-filter-chip ${activeCategory === "all" ? "is-active" : ""}`}
          aria-pressed={activeCategory === "all"}
          onClick={() => setActiveCategory("all")}
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className={`tl-filter-chip ${activeCategory === category.id ? "is-active" : ""}`}
            aria-pressed={activeCategory === category.id}
            onClick={() => setActiveCategory(category.id)}
          >
            {category.name}
          </button>
        ))}
      </div>

      {visibleCategories.map((category) => (
        <section className="tl-category" key={category.id}>
          <div className="tl-category-heading">
            <div>
              <span className="tl-category-number">
                {category.caption} · {category.items.length} PIECES
              </span>
              <h3>{category.name}</h3>
              <p>{category.description}</p>
            </div>

            <div className="tl-category-controls">
              <button
                type="button"
                onClick={() => scrollCarousel(category.id, -1)}
                aria-label={`Previous ${category.name}`}
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(category.id, 1)}
                aria-label={`Next ${category.name}`}
              >
                →
              </button>
            </div>
          </div>

          <div
            className="tl-carousel"
            ref={(element) => {
              carouselRefs.current[category.id] = element;
            }}
            onPointerDown={(event) => handlePointerDown(event, category.id)}
            onPointerMove={(event) => handlePointerMove(event, category.id)}
            onPointerUp={() => handlePointerUp(category.id)}
            onPointerCancel={() => handlePointerUp(category.id)}
            onClickCapture={(event) => {
              const state = dragStates.current[category.id];
              if (state?.moved) {
                event.preventDefault();
                event.stopPropagation();
                state.moved = false;
              }
            }}
          >
            {category.items.map((item) =>
              item.image ? (
              <button
                type="button"
                className="tl-card"
                key={item.id}
                onClick={() => setActive({ item, categoryName: category.name })}
                aria-label={`View ${item.name}`}
              >
                <span className="tl-card-art">
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={880}
                    height={1184}
                    sizes="(max-width: 600px) 78vw, (max-width: 900px) 40vw, 280px"
                    className="tl-card-img"
                  />
                  <span className="tl-card-tag">{category.name}</span>
                </span>
                <span className="tl-card-info">
                  <strong>{item.name}</strong>
                  <small>{item.print} · {item.fabric}</small>
                </span>
              </button>
              ) : null
            )}
          </div>
        </section>
      ))}

      {active ? (
        <ShowcaseDetail
          item={active.item}
          categoryName={active.categoryName}
          onClose={() => setActive(null)}
        />
      ) : null}
    </>
  );
}
