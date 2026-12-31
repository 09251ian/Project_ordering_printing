"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ShowcaseCategory, ShowcaseItem } from "@/lib/showcase";
import { ShowcaseCarousel3D } from "@/components/customer/ShowcaseCarousel3D";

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
          </div>

          <ShowcaseCarousel3D
            items={category.items}
            categoryName={category.name}
            onViewDetails={(item) =>
              setActive({ item, categoryName: category.name })
            }
          />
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
