"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createOrder } from "@/app/actions/customer-orders";
import { createOrderForCustomer } from "@/app/actions/staff-orders";
import { formatMoney } from "@/lib/workflow";
import type { DeliveryType, FabricRecord, ProductRecord } from "@/lib/types";
import Image from "next/image";

/* ------------------------------------------------------------------ */
/* Customer studio helpers                                             */
/* ------------------------------------------------------------------ */

const PRODUCT_IMAGE_BY_ID: Record<number, string> = {
  1: "/products/classic-tshirt.jpg",
  2: "/products/hoodie.jpg",
  3: "/products/tote-bag.jpg",
  4: "/products/polo-shirt.jpg",
  5: "/products/jersey.jpg",
};

function productImage(product: ProductRecord): string | null {
  if (PRODUCT_IMAGE_BY_ID[product.product_id]) {
    return PRODUCT_IMAGE_BY_ID[product.product_id];
  }
  const name = (product.product_name || "").toLowerCase();
  if (name.includes("hoodie")) return "/products/hoodie.jpg";
  if (name.includes("polo")) return "/products/polo-shirt.jpg";
  if (name.includes("jersey")) return "/products/jersey.jpg";
  if (name.includes("tote") || name.includes("bag")) return "/products/tote-bag.jpg";
  if (name.includes("shirt") || name.includes("tee")) return "/products/classic-tshirt.jpg";
  return null;
}

const FABRIC_SWATCH: Record<string, { color: string; pattern: string }> = {
  "Cotton Jersey": { color: "#d9d6cf", pattern: "repeating-linear-gradient(45deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 6px)" },
  "Cotton Fleece": { color: "#3a3a3f", pattern: "repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 4px)" },
  Canvas: { color: "#c9b89a", pattern: "repeating-linear-gradient(0deg, rgba(0,0,0,0.05) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,0.05) 0 1px, transparent 1px 3px)" },
  "Polyester Dri-Fit": { color: "#397f9b", pattern: "repeating-linear-gradient(135deg, rgba(255,255,255,0.12) 0 2px, transparent 2px 8px)" },
};

function fabricSwatch(fabric: FabricRecord) {
  return FABRIC_SWATCH[fabric.fabric_name] ?? { color: "#c5a263", pattern: "none" };
}

export function NewOrderForm({
  products,
  fabrics,
  onSuccess,
  withCustomerName = false,
  variant = "default",
}: {
  products: ProductRecord[];
  fabrics: FabricRecord[];
  onSuccess?: () => void;
  withCustomerName?: boolean;
  variant?: "default" | "customer";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [productId, setProductId] = useState<string>("");
  const [fabricId, setFabricId] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("1");
  const [notes, setNotes] = useState("");
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("PICKUP");
  const [location, setLocation] = useState("");
  const [design, setDesign] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  /* customer studio state */
  const [studioRotation, setStudioRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [fabricPreview, setFabricPreview] = useState<FabricRecord | null>(null);
  const swatchRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const fabricClickTimerRef = useRef<number | null>(null);
  const fabricLastClickRef = useRef<{ id: number; time: number } | null>(null);
  const DOUBLE_CLICK_DELAY = 300;

  function handleFabricSwatchClick(fabric: FabricRecord, now: number) {
    const last = fabricLastClickRef.current;
    if (last && last.id === fabric.fabric_id && now - last.time < DOUBLE_CLICK_DELAY) {
      // Double click: open enlarged preview only, do not change selection.
      if (fabricClickTimerRef.current !== null) {
        window.clearTimeout(fabricClickTimerRef.current);
        fabricClickTimerRef.current = null;
      }
      fabricLastClickRef.current = null;
      setFabricPreview(fabric);
      return;
    }
    fabricLastClickRef.current = { id: fabric.fabric_id, time: now };
    if (fabricClickTimerRef.current !== null) {
      window.clearTimeout(fabricClickTimerRef.current);
    }
    fabricClickTimerRef.current = window.setTimeout(() => {
      // Single click: select fabric.
      setFabricId(String(fabric.fabric_id));
      fabricClickTimerRef.current = null;
    }, DOUBLE_CLICK_DELAY);
  }

  // Close enlarged preview on Escape.
  useEffect(() => {
    if (!fabricPreview) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setFabricPreview(null);
        event.stopImmediatePropagation();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [fabricPreview]);

  // Clear pending single-click timer on unmount.
  useEffect(() => {
    return () => {
      if (fabricClickTimerRef.current !== null) {
        window.clearTimeout(fabricClickTimerRef.current);
        fabricClickTimerRef.current = null;
      }
    };
  }, []);
  const pointerStartRef = useRef<{ x: number; rotation: number; moved: boolean } | null>(null);
  const rotationRef = useRef(0);

  const selectedProduct = useMemo(
    () => products.find((p) => p.product_id === Number(productId)) ?? null,
    [products, productId]
  );

  const selectedFabric = useMemo(
    () => fabrics.find((f) => f.fabric_id === Number(fabricId)) ?? null,
    [fabrics, fabricId]
  );

  const qtyNumber = Math.max(0, Math.floor(Number(quantity) || 0));
  const total = selectedProduct ? Number(selectedProduct.base_price) * qtyNumber : 0;

  const n = products.length;
  const step = n > 0 ? 360 / n : 0;
  const activeProductIndex = useMemo(() => {
    if (!productId) return 0;
    const idx = products.findIndex((p) => p.product_id === Number(productId));
    return idx >= 0 ? idx : 0;
  }, [products, productId]);

  /* keep rotation synced with active product */
  useEffect(() => {
    if (n === 0) return;
    const rot = -activeProductIndex * step;
    setStudioRotation(rot);
    rotationRef.current = rot;
  }, [activeProductIndex, n, step]);

  useEffect(() => {
    if (!fabricId) return;
    const el = swatchRefs.current[Number(fabricId)];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [fabricId]);

  function rotateToIndex(index: number) {
    if (n === 0) return;
    const i = ((index % n) + n) % n;
    const product = products[i];
    if (product) setProductId(String(product.product_id));
    const rot = -i * step;
    setStudioRotation(rot);
    rotationRef.current = rot;
  }

  function snapRotation(rot: number) {
    if (n === 0 || step === 0) return;
    const raw = -rot / step;
    let index = Math.round(raw);
    index = ((index % n) + n) % n;
    rotateToIndex(index);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    pointerStartRef.current = { x: event.clientX, rotation: rotationRef.current, moved: false };
    setDragging(true);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = pointerStartRef.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (!start.moved && Math.abs(dx) > 6) start.moved = true;
    if (start.moved) {
      const newRot = start.rotation + dx * 0.45;
      rotationRef.current = newRot;
      setStudioRotation(newRot);
    }
  }

  function handlePointerUp() {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    setDragging(false);
    if (start?.moved) {
      snapRotation(rotationRef.current);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (withCustomerName && !customerName.trim()) {
      setError("Enter the name of who ordered.");
      return;
    }
    if (!selectedProduct) {
      setError("Choose a product.");
      return;
    }
    if (!fabricId) {
      setError("Choose a fabric.");
      return;
    }
    if (qtyNumber < 1) {
      setError("Quantity must be at least 1.");
      return;
    }
    if (deliveryType === "DELIVERY" && !location.trim()) {
      setError("Location is required for delivery.");
      return;
    }

    startTransition(async () => {
      let designUrl: string | undefined;
      if (design) {
        const fd = new FormData();
        fd.append("file", design);
        fd.append("upload_preset", process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);

        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
          { method: "POST", body: fd }
        );
        const data = (await res.json()) as {
          secure_url?: string;
          error?: { message?: string };
        };
        if (!res.ok || !data.secure_url) {
          setError(data.error?.message ?? "Design upload failed.");
          return;
        }
        designUrl = data.secure_url;
      }

      const orderInput = {
        productId: selectedProduct.product_id,
        fabricId: Number(fabricId),
        quantity: qtyNumber,
        notes,
        deliveryType,
        deliveryAddress: location,
        designUrl,
      };
      const result = withCustomerName
        ? await createOrderForCustomer({ ...orderInput, customerName })
        : await createOrder(orderInput);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (onSuccess) {
        onSuccess();
      } else {
        router.push("/customer/orders");
      }
      router.refresh();
    });
  }

  const isCustomer = variant === "customer";

  /* ---------------- default variant (unchanged) ---------------- */
  if (!isCustomer) {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        {withCustomerName ? (
          <div>
            <label htmlFor="customerName" className="mb-1 block text-sm font-medium">
              Name of who ordered
            </label>
            <input
              id="customerName"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              required
              placeholder="Customer name"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="product" className="mb-1 block text-sm font-medium">
              Product
            </label>
            <select
              id="product"
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select product</option>
              {products.map((product) => (
                <option key={product.product_id} value={product.product_id}>
                  {product.product_name} ({product.category}) - PHP{" "}
                  {formatMoney(product.base_price)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fabric" className="mb-1 block text-sm font-medium">
              Fabric
            </label>
            <select
              id="fabric"
              value={fabricId}
              onChange={(event) => setFabricId(event.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select fabric</option>
              {fabrics.map((fabric) => (
                <option key={fabric.fabric_id} value={fabric.fabric_id}>
                  {fabric.fabric_name}
                  {fabric.gsm ? ` (${fabric.gsm} GSM)` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quantity" className="mb-1 block text-sm font-medium">
              Quantity
            </label>
            <input
              id="quantity"
              type="number"
              min={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="deliveryType" className="mb-1 block text-sm font-medium">
              Delivery type
            </label>
            <select
              id="deliveryType"
              value={deliveryType}
              onChange={(event) =>
                setDeliveryType(event.target.value as DeliveryType)
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="PICKUP">Pickup</option>
              <option value="DELIVERY">Deliver</option>
            </select>
          </div>
        </div>

        {deliveryType === "DELIVERY" ? (
          <div>
            <label htmlFor="location" className="mb-1 block text-sm font-medium">
              Location
            </label>
            <textarea
              id="location"
              rows={2}
              required
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="design" className="mb-1 block text-sm font-medium">
            Design reference image (optional)
          </label>
          <label className="tl-upload-area" htmlFor="design">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Selected design preview"
                className="tl-upload-preview"
              />
            ) : (
              <>
                <span style={{ fontSize: 28, color: "var(--tl-primary-soft)" }}>
                  ⤒
                </span>
                <span className="tl-upload-hint">Tap to choose an image</span>
              </>
            )}
            <input
              id="design"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setDesign(file);
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                setPreviewUrl(file ? URL.createObjectURL(file) : null);
              }}
            />
          </label>
          {design ? <p className="tl-upload-filename">{design.name}</p> : null}
          <p className="tl-upload-hint">
            {withCustomerName
              ? "Every order starts with a mock up for the customer to review. You can add a design reference image to help the designer."
              : "Every order starts with a mock up for your review. You can add a design reference image to help the designer."}
          </p>
        </div>

        <div>
          <label htmlFor="notes" className="mb-1 block text-sm font-medium">
            Notes (size, color, design instructions)
          </label>
          <textarea
            id="notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <p className="text-right text-base font-bold">
          Estimated total: PHP {formatMoney(total)}
        </p>

        {error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
        >
          {pending ? "Placing order..." : "Place order"}
        </button>
      </form>
    );
  }

  /* ---------------- customer studio ---------------- */
  return (
    <form onSubmit={handleSubmit} className="tl-studio-form">
      {withCustomerName ? (
        <div className="tl-studio-field">
          <label htmlFor="customerName" className="tl-studio-label">
            Name of who ordered
          </label>
          <input
            id="customerName"
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            required
            placeholder="Customer name"
            className="tl-studio-input"
          />
        </div>
      ) : null}

      {/* Product 3D carousel */}
      <section className="tl-studio-section" aria-label="Product selection">
        <div className="tl-studio-section-head">
          <span className="tl-eyebrow">PRODUCT</span>
          <h3 className="tl-studio-h3">Choose your product</h3>
        </div>

        <div
          className={`tl-studio-carousel-wrap ${dragging ? "is-dragging" : ""}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: "pan-y" }}
        >
          <div
            className="tl-studio-carousel-stage"
            style={{ transform: `rotateY(${studioRotation}deg)` }}
          >
            {products.map((product, index) => {
              const img = productImage(product);
              return (
                <button
                  type="button"
                  key={product.product_id}
                  className={`tl-studio-product ${
                    index === activeProductIndex ? "is-active" : ""
                  }`}
                  style={{
                    transform: `rotateY(${index * step}deg) translateZ(var(--tl-studio-radius))`,
                  }}
                  onClick={() => rotateToIndex(index)}
                  aria-label={`Select ${product.product_name}`}
                  aria-pressed={index === activeProductIndex}
                >
                  <span className="tl-studio-product-card">
                    {img ? (
                      <span
                        className="tl-studio-product-imgwrap"
                        style={{
                          ["--fabric-overlay" as never]: selectedFabric
                            ? fabricSwatch(selectedFabric).color
                            : "transparent",
                        }}
                      >
                        <Image
                          src={img}
                          alt={product.product_name}
                          width={880}
                          height={1184}
                          sizes="(max-width: 600px) 40vw, 240px"
                          className="tl-studio-product-img"
                          draggable={false}
                        />
                        {selectedFabric ? (
                          <span
                            className="tl-studio-fabric-overlay"
                            style={{
                              background: fabricSwatch(selectedFabric).pattern,
                              backgroundColor: fabricSwatch(selectedFabric).color,
                            }}
                          />
                        ) : null}
                      </span>
                    ) : (
                      <span className="tl-studio-product-placeholder">
                        <strong>{product.product_name}</strong>
                        <small>{product.category}</small>
                      </span>
                    )}
                    <span className="tl-studio-product-tag">{product.category}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="tl-studio-hint">Drag or swipe to rotate. Tap a product to select it.</p>

        <div className="tl-studio-field">
          <label htmlFor="product" className="tl-studio-label">
            Product dropdown
          </label>
          <select
            id="product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            className="tl-studio-input"
          >
            <option value="">Select product</option>
            {products.map((product) => (
              <option key={product.product_id} value={product.product_id}>
                {product.product_name} ({product.category}) - PHP{" "}
                {formatMoney(product.base_price)}
              </option>
            ))}
          </select>
        </div>

        {selectedProduct ? (
          <div className="tl-studio-product-info">
            <strong>{selectedProduct.product_name}</strong>
            <span>{selectedProduct.description}</span>
            <span className="tl-studio-price">
              PHP {formatMoney(selectedProduct.base_price)}
            </span>
          </div>
        ) : null}
      </section>

      {/* Fabric horizontal swatches */}
      <section className="tl-studio-section" aria-label="Fabric selection">
        <div className="tl-studio-section-head">
          <span className="tl-eyebrow">FABRIC</span>
          <h3 className="tl-studio-h3">Choose your fabric</h3>
        </div>

        <div className="tl-studio-swatches" role="list">
          {fabrics.map((fabric) => {
            const sw = fabricSwatch(fabric);
            const active = fabric.fabric_id === Number(fabricId);
            return (
              <button
                type="button"
                key={fabric.fabric_id}
                role="listitem"
                className={`tl-studio-swatch ${active ? "is-active" : ""}`}
                onClick={(event) => handleFabricSwatchClick(fabric, event.timeStamp)}
                ref={(el) => {
                  swatchRefs.current[fabric.fabric_id] = el;
                }}
                aria-label={`Select ${fabric.fabric_name}`}
                aria-pressed={active}
              >
                <span
                  className="tl-studio-swatch-chip"
                  style={{ background: sw.pattern, backgroundColor: sw.color }}
                />
                <span className="tl-studio-swatch-name">{fabric.fabric_name}</span>
                {fabric.gsm ? (
                  <span className="tl-studio-swatch-gsm">{fabric.gsm} GSM</span>
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="tl-studio-hint">
          Single click to select. Double click to enlarge preview.
        </p>

        <div className="tl-studio-field">
          <label htmlFor="fabric" className="tl-studio-label">
            Fabric dropdown
          </label>
          <select
            id="fabric"
            value={fabricId}
            onChange={(event) => setFabricId(event.target.value)}
            className="tl-studio-input"
          >
            <option value="">Select fabric</option>
            {fabrics.map((fabric) => (
              <option key={fabric.fabric_id} value={fabric.fabric_id}>
                {fabric.fabric_name}
                {fabric.gsm ? ` (${fabric.gsm} GSM)` : ""}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Form fields */}
      <div className="tl-studio-grid">
        <div className="tl-studio-field">
          <label htmlFor="quantity" className="tl-studio-label">
            Quantity
          </label>
          <input
            id="quantity"
            type="number"
            min={1}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            className="tl-studio-input"
          />
        </div>

        <div className="tl-studio-field">
          <label htmlFor="deliveryType" className="tl-studio-label">
            Delivery type
          </label>
          <select
            id="deliveryType"
            value={deliveryType}
            onChange={(event) =>
              setDeliveryType(event.target.value as DeliveryType)
            }
            className="tl-studio-input"
          >
            <option value="PICKUP">Pickup</option>
            <option value="DELIVERY">Deliver</option>
          </select>
        </div>
      </div>

      {deliveryType === "DELIVERY" ? (
        <div className="tl-studio-field">
          <label htmlFor="location" className="tl-studio-label">
            Location
          </label>
          <textarea
            id="location"
            rows={2}
            required
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="tl-studio-input"
          />
        </div>
      ) : null}

      <div className="tl-studio-field">
        <label htmlFor="design" className="tl-studio-label">
          Design reference image (optional)
        </label>
        <label className="tl-upload-area" htmlFor="design">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Selected design preview"
              className="tl-upload-preview"
            />
          ) : (
            <>
              <span style={{ fontSize: 28, color: "var(--tl-primary-soft)" }}>
                ⤒
              </span>
              <span className="tl-upload-hint">Tap to choose an image</span>
            </>
          )}
          <input
            id="design"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setDesign(file);
              if (previewUrl) URL.revokeObjectURL(previewUrl);
              setPreviewUrl(file ? URL.createObjectURL(file) : null);
            }}
          />
        </label>
        {design ? <p className="tl-upload-filename">{design.name}</p> : null}
        <p className="tl-upload-hint">
          Every order starts with a mock up for your review. You can add a design reference image to help the designer.
        </p>
      </div>

      <div className="tl-studio-field">
        <label htmlFor="notes" className="tl-studio-label">
          Notes (size, color, design instructions)
        </label>
        <textarea
          id="notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="tl-studio-input"
        />
      </div>

      <p className="tl-studio-total">
        Estimated total: PHP {formatMoney(total)}
      </p>

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="tl-studio-submit"
      >
        {pending ? "Placing order..." : "Place order"}
      </button>

      {/* Enlarged fabric preview */}
      {fabricPreview ? (
        <div
          className="tl-fabric-preview-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${fabricPreview.fabric_name} preview`}
          onClick={() => setFabricPreview(null)}
        >
          <div
            className="tl-fabric-preview"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="tl-fabric-preview-close"
              onClick={() => setFabricPreview(null)}
              aria-label="Close preview"
            >
              ✕
            </button>
            <span
              className="tl-fabric-preview-chip"
              style={{
                background: fabricSwatch(fabricPreview).pattern,
                backgroundColor: fabricSwatch(fabricPreview).color,
              }}
            />
            <div className="tl-fabric-preview-info">
              <strong>{fabricPreview.fabric_name}</strong>
              {fabricPreview.gsm ? <span>{fabricPreview.gsm} GSM</span> : null}
              <p>Preview of fabric texture and color.</p>
            </div>
          </div>
        </div>
      ) : null}
    </form>
  );
}
