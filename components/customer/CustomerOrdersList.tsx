/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cancelOrder } from "@/app/actions/customer-orders";
import { markOrderMessagesRead } from "@/app/actions/messages";
import { ChatBox } from "@/components/customer/ChatBox";
import { NewOrderModal } from "@/components/customer/NewOrderModal";
import { OrderProgressModal } from "@/components/customer/OrderProgressModal";
import { ReviewModal } from "@/components/customer/ReviewModal";
import { usePolling } from "@/components/usePolling";
import {
  findApprovedMockUpUrl,
  formatPeso,
  orderDateTime,
  prettyStatus,
} from "@/lib/staff-ui";
import {
  QUANTITY_STATUSES,
  describeStaffUpdate,
  formatDate,
  getStageState,
  parseOrderItems,
  statusLabel,
} from "@/lib/workflow";
import type {
  ChatManager,
  CustomerPollOrder,
  FabricRecord,
  HistoryRecord,
  OrderStatus,
  ProductRecord,
} from "@/lib/types";

type Tone = "danger" | "success" | "warn" | "info" | "neutral";

const PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "MOCK_UP", label: "Mock Up" },
  { status: "TEST_PRINTING", label: "Test Printing" },
  { status: "NAMING_SIZING", label: "Naming Sizing" },
  { status: "MASS_PRINTING", label: "Mass Printing" },
  { status: "HEAT_PRESSING", label: "Heat Pressing" },
  { status: "CUTTING", label: "Cutting" },
  { status: "SEWING", label: "Sewing" },
  { status: "PACKAGING", label: "Packaging" },
];

const STATUS_RANK: Record<OrderStatus, number> = {
  APPROVED: 0,
  MOCK_UP: 1,
  TEST_PRINTING: 2,
  NAMING_SIZING: 3,
  MASS_PRINTING: 4,
  HEAT_PRESSING: 5,
  CUTTING: 6,
  SEWING: 7,
  PACKAGING: 8,
  DELIVERY: 9,
  FINISHED: 10,
  CANCELLED: 11,
};

function DesignImage({
  src,
  alt,
  fallback,
}: {
  src: string | null;
  alt: string;
  fallback?: ReactNode;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <>{fallback ?? null}</>;
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src)}
    />
  );
}

function Icon({ children, size = 15 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      className="po-ic"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ic = {
  back: (
    <Icon>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Icon>
  ),
  prev: (
    <Icon>
      <path d="M15 5l-7 7 7 7" />
    </Icon>
  ),
  next: (
    <Icon>
      <path d="M9 5l7 7-7 7" />
    </Icon>
  ),
  chat: (
    <Icon>
      <path d="M4 5.5h16v11H9l-5 4v-15z" />
    </Icon>
  ),
  eye: (
    <Icon>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  ),
  pencil: (
    <Icon>
      <path d="M4 20l4.5-1 10-10-3.5-3.5-10 10L4 20z" />
      <path d="M13.5 7l3.5 3.5" />
    </Icon>
  ),
  star: (
    <Icon>
      <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8L12 3.5z" />
    </Icon>
  ),
  ban: (
    <Icon>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M6 6l12 12" />
    </Icon>
  ),
  arrow: (
    <Icon>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  ),
};

function statusBadge(order: CustomerPollOrder): string {
  if (order.status === "CANCELLED") return "Cancelled";
  if (order.status === "FINISHED") return "Finished";
  if (order.status === "APPROVED" && order.accepted_by_id === null) {
    return "Approved - Waiting Acceptance";
  }
  if (order.accepted_by_id !== null) {
    return order.is_started ? "Under Process" : prettyStatus(order.status);
  }
  return `Ready for ${prettyStatus(order.status)}`;
}

function statusTone(order: CustomerPollOrder): Tone {
  if (order.status === "CANCELLED") return "danger";
  if (order.status === "FINISHED") return "success";
  if (order.accepted_by_id !== null) return order.is_started ? "warn" : "info";
  return order.stage_ready ? "info" : "neutral";
}

function footerStatus(order: CustomerPollOrder): {
  text: string;
  className: string;
} {
  if (order.status === "CANCELLED") {
    return { text: "Cancelled", className: "tl-tone-danger" };
  }
  if (order.status === "FINISHED") {
    return { text: "Completed", className: "tl-tone-success" };
  }
  if (order.accepted_by_id !== null) {
    if (order.is_started) {
      return {
        text: `Under Process — ${prettyStatus(order.status)} by ${
          order.accepted_by_name ?? "Staff"
        }`,
        className: "tl-tone-warn",
      };
    }
    return {
      text: `Accepted by ${order.accepted_by_name ?? "Staff"} (${
        order.accepted_by_role ?? "STAFF"
      })`,
      className: "tl-tone-neutral",
    };
  }
  if (order.stage_ready) {
    const text =
      order.status === "APPROVED"
        ? "Waiting for staff acceptance"
        : `Ready for ${
            order.required_role
              ? prettyStatus(order.required_role)
              : prettyStatus(order.status)
          }`;
    return { text, className: "tl-tone-info" };
  }
  return {
    text: prettyStatus(order.status),
    className: "tl-tone-neutral",
  };
}

function orderCanReview(order: CustomerPollOrder): boolean {
  const stage = getStageState(order.history, order.status);
  return (
    stage.pendingReview &&
    stage.latestUpload !== null &&
    !QUANTITY_STATUSES.includes(order.status)
  );
}

function orderCanCancel(order: CustomerPollOrder): boolean {
  return (
    order.status === "APPROVED" &&
    order.accepted_by_id === null &&
    !order.is_started
  );
}

function orderImageUrl(order: CustomerPollOrder): string | null {
  return (
    findApprovedMockUpUrl(order.history) ??
    order.image_url ??
    order.latest_image_url ??
    null
  );
}

function orderProduct(order: CustomerPollOrder): {
  name: string;
  category: string;
  quantity: number | null;
} {
  const items = parseOrderItems(order.notes);
  if (items.length === 0) {
    return {
      name: order.item_summary || "Custom order",
      category: "Custom printing",
      quantity: null,
    };
  }
  const categories = Array.from(
    new Set(items.map((item) => item.category).filter(Boolean))
  );
  return {
    name:
      items.length === 1
        ? items[0].name
        : `${items[0].name} +${items.length - 1} more`,
    category: categories.join(", ") || "Custom printing",
    quantity: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

function historyTone(status: OrderStatus): string {
  if (status === "CANCELLED") return "is-danger";
  if (status === "FINISHED") return "is-success";
  return "";
}

function updateText(row: HistoryRecord): string {
  const text = describeStaffUpdate(row.remarks, row.status);
  if (text) return text;
  return `Status set to ${prettyStatus(row.status)}.`;
}

export function CustomerOrdersList({
  initialOrders,
  products,
  fabrics,
  currentUserId,
  managers,
}: {
  initialOrders: CustomerPollOrder[];
  products: ProductRecord[];
  fabrics: FabricRecord[];
  currentUserId: number;
  managers: ChatManager[];
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [designOpen, setDesignOpen] = useState(false);
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [messageOrderId, setMessageOrderId] = useState<number | null>(null);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelMessage, setCancelMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [filter, setFilter] = useState<
    "all" | "active" | "completed" | "cancelled"
  >("all");
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 601px)");
    const resetOnDesktop = () => {
      if (desktop.matches) setFilter("all");
    };
    resetOnDesktop();
    desktop.addEventListener("change", resetOnDesktop);
    return () => desktop.removeEventListener("change", resetOnDesktop);
  }, []);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );

  const { data, refresh } = usePolling<CustomerPollOrder[]>(async () => {
    const response = await fetch("/api/poll/customer-orders", {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Could not load orders.");
    return (await response.json()) as CustomerPollOrder[];
  }, 3000);

  const orders = data ?? initialOrders;

  const { data: unreadData, refresh: refreshUnread } = usePolling<number[]>(
    async () => {
      const response = await fetch("/api/poll/unread-messages", {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not load unread messages.");
      return (await response.json()) as number[];
    },
    3000
  );
  const unreadOrderIds = new Set(unreadData ?? []);

  const selectedOrder =
    orders.find((order) => order.order_id === selectedId) ?? null;

  const activeCount = orders.filter(
    (order) => order.status !== "FINISHED" && order.status !== "CANCELLED"
  ).length;
  const completedCount = orders.filter(
    (order) => order.status === "FINISHED"
  ).length;
  const cancelledCount = orders.filter(
    (order) => order.status === "CANCELLED"
  ).length;
  const visibleOrders =
    filter === "all"
      ? orders
      : filter === "active"
        ? orders.filter(
            (order) =>
              order.status !== "FINISHED" && order.status !== "CANCELLED"
          )
        : filter === "completed"
          ? orders.filter((order) => order.status === "FINISHED")
          : orders.filter((order) => order.status === "CANCELLED");

  const navOrders =
    selectedOrder && visibleOrders.some((o) => o.order_id === selectedOrder.order_id)
      ? visibleOrders
      : orders;
  const selectedIndex = selectedOrder
    ? navOrders.findIndex((order) => order.order_id === selectedOrder.order_id)
    : -1;
  const hasPager = navOrders.length > 1;
  const navKey = navOrders.map((order) => order.order_id).join(",");

  function openFocus(orderId: number) {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setClosing(false);
    setDesignOpen(false);
    setDetailOpen(false);
    setSelectedId(orderId);
  }

  function closeFocus() {
    if (closing) return;
    setDesignOpen(false);
    setClosing(true);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      setSelectedId(null);
      setClosing(false);
      closeTimer.current = null;
    }, 420);
  }

  function stepOrder(dir: number) {
    if (closing || navOrders.length < 2 || selectedId === null) return;
    const current = navOrders.findIndex((o) => o.order_id === selectedId);
    const base = current < 0 ? 0 : current;
    const next = navOrders[(base + dir + navOrders.length) % navOrders.length];
    if (!next) return;
    setDesignOpen(false);
    setDetailOpen(false);
    setReviewId(null);
    setMessageOrderId(null);
    setSelectedId(next.order_id);
  }

  function openMessages(orderId: number) {
    setMessageOrderId(orderId);
    void (async () => {
      await markOrderMessagesRead(orderId);
      await refreshUnread();
    })();
  }

  useEffect(() => {
    if (selectedId === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (focusRef.current) focusRef.current.scrollTop = 0;
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedId]);

  useEffect(() => {
    if (selectedId === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (
        reviewId !== null ||
        messageOrderId !== null ||
        cancelId !== null ||
        designOpen ||
        detailOpen
      ) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeFocus();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepOrder(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepOrder(1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedId,
    closing,
    navKey,
    reviewId,
    messageOrderId,
    cancelId,
    designOpen,
    detailOpen,
  ]);

  if (orders.length === 0) {
    return (
      <div className="po-empty">
        <span className="po-eyebrow">ORDER ATELIER</span>
        <h2>The shelf is quiet.</h2>
        <p>You have no orders yet. Start your first custom print request.</p>
        <NewOrderModal products={products} fabrics={fabrics} variant="customer" />
      </div>
    );
  }

  const reviewOrder =
    orders.find((order) => order.order_id === reviewId) ?? null;
  const reviewHistory = reviewOrder ? reviewOrder.history : [];
  const reviewStage =
    reviewOrder ? getStageState(reviewHistory, reviewOrder.status) : null;

  const selectedCanReview = selectedOrder ? orderCanReview(selectedOrder) : false;
  const selectedCanCancel = selectedOrder ? orderCanCancel(selectedOrder) : false;
  const selectedStage = selectedOrder
    ? getStageState(selectedOrder.history, selectedOrder.status)
    : null;
  const selectedProduct = selectedOrder
    ? orderProduct(selectedOrder)
    : { name: "", category: "", quantity: null };
  const selectedImage = selectedOrder ? orderImageUrl(selectedOrder) : null;
  const selectedRank = selectedOrder ? STATUS_RANK[selectedOrder.status] : 0;
  const selectedIsCancelled = selectedOrder?.status === "CANCELLED";
  const selectedIsFinished = selectedOrder?.status === "FINISHED";
  const doneSteps =
    selectedOrder && !selectedIsCancelled
      ? PROGRESS_STEPS.filter((_, index) => selectedRank > index + 1).length
      : 0;
  const progressPercent = selectedIsCancelled
    ? 0
    : selectedIsFinished
      ? 100
      : Math.round((doneSteps / PROGRESS_STEPS.length) * 100);
  const progressLabel = selectedIsCancelled
    ? "Cancelled"
    : selectedIsFinished
      ? "Complete"
      : selectedRank >= 9
        ? "Delivery"
        : selectedRank >= 1
          ? `Stage ${selectedRank} of ${PROGRESS_STEPS.length}`
          : "Not started";
  const currentStageText = selectedOrder
    ? selectedIsCancelled
      ? "Cancelled"
      : selectedIsFinished
        ? "Finished"
        : selectedOrder.accepted_by_id !== null && selectedOrder.is_started
          ? `Under Process — ${prettyStatus(selectedOrder.status)}`
          : prettyStatus(selectedOrder.status)
    : "";
  const statusNote = selectedOrder
    ? selectedIsCancelled
      ? "Order stopped before completion"
      : selectedIsFinished
        ? "Completed and handed over"
        : selectedOrder.accepted_by_id !== null
          ? selectedOrder.is_started
            ? `Under Process — ${prettyStatus(selectedOrder.status)}`
            : `Accepted — ${prettyStatus(selectedOrder.status)}`
          : selectedOrder.stage_ready
            ? "Waiting for staff acceptance"
            : prettyStatus(selectedOrder.status)
    : "";
  const selectedHistory = selectedOrder ? selectedOrder.history : [];
  const prevOrder =
    selectedOrder && hasPager && selectedIndex >= 0
      ? navOrders[
          (selectedIndex - 1 + navOrders.length) % navOrders.length
        ]
      : null;
  const nextOrder =
    selectedOrder && hasPager && selectedIndex >= 0
      ? navOrders[(selectedIndex + 1) % navOrders.length]
      : null;

  return (
    <>
      <div className="po-shelf-wrap">
        <div className="po-filters" role="group" aria-label="Filter orders">
          <button
            type="button"
            className={`po-chip ${filter === "all" ? "is-active" : ""}`}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All ({orders.length})
          </button>
          <button
            type="button"
            className={`po-chip ${filter === "active" ? "is-active" : ""}`}
            aria-pressed={filter === "active"}
            onClick={() => setFilter("active")}
          >
            Active ({activeCount})
          </button>
          <button
            type="button"
            className={`po-chip ${filter === "completed" ? "is-active" : ""}`}
            aria-pressed={filter === "completed"}
            onClick={() => setFilter("completed")}
          >
            Completed ({completedCount})
          </button>
          <button
            type="button"
            className={`po-chip ${filter === "cancelled" ? "is-active" : ""}`}
            aria-pressed={filter === "cancelled"}
            onClick={() => setFilter("cancelled")}
          >
            Cancelled ({cancelledCount})
          </button>
        </div>

        {visibleOrders.length === 0 ? (
          <div className="po-empty">
            <span className="po-eyebrow">EMPTY DISPLAY</span>
            <h2>No orders in this view.</h2>
            <p>Choose another collection filter to see your orders.</p>
          </div>
        ) : (
          <div className="po-shelf">
            {visibleOrders.map((order, index) => {
              const footer = footerStatus(order);
              const tone = statusTone(order);
              const canReview = orderCanReview(order);
              const canCancel = orderCanCancel(order);
              const unread = unreadOrderIds.has(order.order_id);
              return (
                <article key={order.order_id} className="po-niche">
                  <button
                    type="button"
                    onClick={() => openFocus(order.order_id)}
                    className="po-niche-hit"
                    aria-label={`Open order ${order.order_id} — ${
                      order.item_summary || "custom order"
                    }`}
                  >
                    <span className="po-niche-light" aria-hidden="true" />
                    <span className="po-niche-frame">
                      <span className="po-niche-art">
                        <DesignImage
                          src={order.image_url}
                          alt={`Customer design for order ${order.order_id}`}
                          fallback={
                            <span className="po-niche-blank">
                              {order.status === "SEWING"
                                ? "Sewing stage"
                                : "No design image yet"}
                            </span>
                          }
                        />
                      </span>
                    </span>
                    <span className="po-niche-info">
                      <span className="po-niche-kicker">
                        N° {String(index + 1).padStart(2, "0")} · Order #
                        {order.order_id}
                      </span>
                      <strong className="po-niche-name">
                        {order.item_summary || "Custom order"}
                      </strong>
                      <span className="po-niche-meta">{order.customer_name}</span>
                      <span className="po-niche-meta">
                        {formatPeso(order.total_amount)} ·{" "}
                        {orderDateTime(order)}
                      </span>
                      <span className={`po-pill po-pill-${tone}`}>
                        {statusBadge(order)}
                      </span>
                      <span className="po-niche-status">{footer.text}</span>
                      <span className="po-niche-cta">
                        Enter display {ic.arrow}
                      </span>
                    </span>
                  </button>

                  <div className="po-niche-actions">
                    {canReview ? (
                      <button
                        type="button"
                        onClick={() => setReviewId(order.order_id)}
                        className="po-mini po-mini-gold"
                      >
                        Review
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openMessages(order.order_id)}
                      className="po-mini"
                      aria-label={`Message manager about order ${order.order_id}`}
                      title="Message manager"
                    >
                      {ic.chat}
                      Chat
                      {unread ? (
                        <span className="po-dot" aria-label="Unread messages" />
                      ) : null}
                    </button>
                    {canCancel ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelMessage(null);
                          setCancelId(order.order_id);
                        }}
                        className="po-mini po-mini-danger"
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {selectedOrder ? (
        <div
          ref={focusRef}
          className={`po-focus ${closing ? "is-closing" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={`Order #${selectedOrder.order_id} showcase`}
        >
          <div className="po-focus-top">
            <span className="po-focus-brand">
              PM GRAFICOS <i>·</i> ORDER ATELIER
            </span>
            <div className="po-focus-tools">
              <button
                type="button"
                className="po-back"
                onClick={closeFocus}
              >
                {ic.back} Shelf
              </button>
              {hasPager ? (
                <div className="po-pager">
                  <button
                    type="button"
                    className="po-pager-btn"
                    onClick={() => stepOrder(-1)}
                    aria-label="Previous order"
                  >
                    {ic.prev}
                  </button>
                  <span className="po-count">
                    {String(selectedIndex + 1).padStart(2, "0")} /{" "}
                    {String(navOrders.length).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    className="po-pager-btn"
                    onClick={() => stepOrder(1)}
                    aria-label="Next order"
                  >
                    {ic.next}
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div
            className="po-focus-inner"
            key={selectedOrder.order_id}
          >
            <div className="po-ghosts" aria-hidden="true">
              {prevOrder ? (
                <div className="po-ghost is-prev">
                  <DesignImage src={orderImageUrl(prevOrder)} alt="" />
                </div>
              ) : null}
              {nextOrder ? (
                <div className="po-ghost is-next">
                  <DesignImage src={orderImageUrl(nextOrder)} alt="" />
                </div>
              ) : null}
            </div>

            <div className="po-focus-grid">
              <section className="po-panel" aria-live="polite">
                <div>
                  <span className="po-eyebrow">
                    Order details · N°{" "}
                    {String(
                      selectedIndex >= 0 ? selectedIndex + 1 : 1
                    ).padStart(2, "0")}
                  </span>
                  <h2 className="po-order-title">
                    Order <i>#{selectedOrder.order_id}</i>
                  </h2>
                  <p className="po-order-sub">
                    {selectedOrder.customer_name} ·{" "}
                    {selectedProduct.name}
                  </p>
                  <div className="po-order-statusline">
                    <span
                      className={`po-pill po-pill-${statusTone(selectedOrder)}`}
                    >
                      {statusBadge(selectedOrder)}
                    </span>
                    <span className="po-order-statusnote">{statusNote}</span>
                  </div>
                </div>

                <div className="po-section">
                  <h3>Order information</h3>
                  <div className="po-rows">
                    <div className="po-row">
                      <span>Order no.</span>
                      <b>#{selectedOrder.order_id}</b>
                    </div>
                    <div className="po-row">
                      <span>Customer</span>
                      <b>{selectedOrder.customer_name}</b>
                    </div>
                    <div className="po-row">
                      <span>Product</span>
                      <b>{selectedProduct.name}</b>
                    </div>
                    <div className="po-row">
                      <span>Category</span>
                      <b>{selectedProduct.category}</b>
                    </div>
                    <div className="po-row">
                      <span>Quantity</span>
                      <b>
                        {selectedProduct.quantity !== null
                          ? `${selectedProduct.quantity} pcs`
                          : "—"}
                      </b>
                    </div>
                    <div className="po-row">
                      <span>Total price</span>
                      <b>{formatPeso(selectedOrder.total_amount)}</b>
                    </div>
                    <div className="po-row">
                      <span>Order date</span>
                      <b>{orderDateTime(selectedOrder)}</b>
                    </div>
                    <div className="po-row">
                      <span>Customer design</span>
                      <b>
                        {selectedImage
                          ? "Attached · shown in display"
                          : "Not uploaded yet"}
                      </b>
                    </div>
                    <div className="po-row">
                      <span>Status</span>
                      <b>{statusBadge(selectedOrder)}</b>
                    </div>
                  </div>
                </div>

                <div className="po-section">
                  <h3>Production progress</h3>
                  <div className="po-progress-head">
                    <b>{currentStageText}</b>
                    <small>{progressLabel}</small>
                  </div>
                  <div
                    className={`po-bar ${selectedIsCancelled ? "is-danger" : ""}`}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressPercent}
                    aria-label="Production progress"
                  >
                    <i style={{ width: `${progressPercent}%` }} />
                  </div>
                  {selectedIsCancelled ? (
                    <p className="po-muted">
                      This order was cancelled before production finished.
                    </p>
                  ) : (
                    <div className="po-steps">
                      {PROGRESS_STEPS.map((step, index) => {
                        const rank = index + 1;
                        const done = selectedRank > rank;
                        const current =
                          selectedRank === rank ||
                          (selectedIsFinished && false);
                        return (
                          <div
                            key={step.status}
                            className={`po-step ${done ? "done" : ""} ${
                              current ? "current" : ""
                            }`}
                          >
                            <span className="dot">{done ? "✓" : rank}</span>
                            <span className="lbl">{step.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="po-section">
                  <h3>Status history &amp; staff updates</h3>
                  {selectedHistory.length === 0 ? (
                    <p className="po-muted">No status history yet.</p>
                  ) : (
                    <ol className="po-updates">
                      {selectedHistory
                        .slice()
                        .reverse()
                        .map((row) => (
                          <li key={row.history_id} className="po-update">
                            <span
                              className={`po-update-dot ${historyTone(
                                row.status
                              )}`}
                              aria-hidden="true"
                            />
                            <div>
                              <div className="po-update-head">
                                <strong>{statusLabel(row.status)}</strong>
                                <time>{formatDate(row.changed_at)}</time>
                              </div>
                              <p>{updateText(row)}</p>
                            </div>
                          </li>
                        ))}
                    </ol>
                  )}
                </div>

                <div className="po-actions">
                  <button
                    type="button"
                    className="po-btn po-btn-gold"
                    onClick={() => setDesignOpen(true)}
                  >
                    {ic.pencil} Mock Up / Design Review
                  </button>
                  <button
                    type="button"
                    className="po-btn po-btn-blue"
                    onClick={() => setDetailOpen(true)}
                  >
                    {ic.eye} View Details
                  </button>
                  <button
                    type="button"
                    className="po-btn po-btn-glass"
                    onClick={() => openMessages(selectedOrder.order_id)}
                  >
                    {ic.chat} Chat
                    {unreadOrderIds.has(selectedOrder.order_id) ? (
                      <span className="po-dot" aria-label="Unread messages" />
                    ) : null}
                  </button>
                  {selectedCanReview ? (
                    <button
                      type="button"
                      className="po-btn po-btn-pink"
                      onClick={() => setReviewId(selectedOrder.order_id)}
                    >
                      {ic.star} Review &amp; Approve
                    </button>
                  ) : null}
                  {selectedCanCancel ? (
                    <button
                      type="button"
                      className="po-btn po-btn-danger"
                      onClick={() => {
                        setCancelMessage(null);
                        setCancelId(selectedOrder.order_id);
                      }}
                    >
                      {ic.ban} Cancel Order
                    </button>
                  ) : null}
                </div>

                <div className="po-focus-nav">
                  <button
                    type="button"
                    className="po-back"
                    onClick={closeFocus}
                  >
                    {ic.back} Back to shelf
                  </button>
                  {hasPager ? (
                    <div className="po-pager">
                      <button
                        type="button"
                        className="po-pager-btn"
                        onClick={() => stepOrder(-1)}
                        aria-label="Previous order"
                      >
                        {ic.prev}
                      </button>
                      <span className="po-count">
                        {String(selectedIndex + 1).padStart(2, "0")} /{" "}
                        {String(navOrders.length).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        className="po-pager-btn"
                        onClick={() => stepOrder(1)}
                        aria-label="Next order"
                      >
                        {ic.next}
                      </button>
                    </div>
                  ) : null}
                </div>
              </section>

              <section
                className="po-stage"
                aria-label={`Design preview for order #${selectedOrder.order_id}`}
              >
                <div className="po-illum">
                  <span className="po-illum-lamp" aria-hidden="true" />
                  <div className="po-illum-mat">
                    <DesignImage
                      src={selectedImage}
                      alt={`Design for order ${selectedOrder.order_id}`}
                      fallback={
                        <span className="po-illum-empty">
                          {selectedOrder.status === "SEWING"
                            ? "No image is needed for sewing."
                            : "No design image for this order yet"}
                        </span>
                      }
                    />
                  </div>
                  <span className="po-illum-plate">
                    N° {selectedOrder.order_id} ·{" "}
                    {selectedOrder.status === "CANCELLED"
                      ? "Cancelled"
                      : selectedOrder.status === "FINISHED"
                        ? "Finished"
                        : "On display"}
                  </span>
                </div>
                <div className="po-stage-caption">
                  <strong>
                    Order #{selectedOrder.order_id} · {selectedProduct.name}
                  </strong>
                  <small>
                    {statusBadge(selectedOrder)} ·{" "}
                    {formatPeso(selectedOrder.total_amount)}
                  </small>
                </div>
              </section>
            </div>
          </div>
        </div>
      ) : null}

      {selectedOrder && detailOpen ? (
        <OrderProgressModal
          key={`${selectedOrder.order_id}-${selectedOrder.status}-${selectedHistory.length}`}
          order={selectedOrder}
          history={selectedHistory}
          onClose={() => setDetailOpen(false)}
          onReview={() => {
            setDetailOpen(false);
            setReviewId(selectedOrder.order_id);
          }}
        />
      ) : null}

      {selectedOrder && designOpen ? (
        <div
          className="tl-modal-backdrop po-design-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Mock up and design for order ${selectedOrder.order_id}`}
          onClick={() => setDesignOpen(false)}
        >
          <div
            className="tl-modal po-design-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="tl-modal-head">
              <h2>Mock Up — Order #{selectedOrder.order_id}</h2>
              <button
                type="button"
                onClick={() => setDesignOpen(false)}
                className="tl-button tl-button-ghost"
              >
                Close
              </button>
            </div>
            <div className="po-design-media">
              <DesignImage
                src={selectedImage}
                alt={`Mock up or design for order ${selectedOrder.order_id}`}
                fallback={<p className="po-design-empty">No design image yet.</p>}
              />
            </div>
            {selectedStage?.latestUpload?.note ? (
              <p className="po-design-note">
                Note: {selectedStage.latestUpload.note}
              </p>
            ) : null}
            {selectedCanReview ? (
              <>
                <p className="po-design-note is-review">
                  {selectedOrder.status === "NAMING_SIZING"
                    ? "Staff submitted naming & sizing details for you to review."
                    : `Staff uploaded a ${statusLabel(
                        selectedOrder.status
                      ).toLowerCase()} image for you to review.`}
                </p>
                <div className="po-design-foot">
                  <button
                    type="button"
                    className="tl-button"
                    onClick={() => {
                      setDesignOpen(false);
                      setReviewId(selectedOrder.order_id);
                    }}
                  >
                    Review &amp; Approve
                  </button>
                </div>
              </>
            ) : (
              <p className="po-design-note">
                {selectedIsFinished
                  ? "This order is finished. The final design is shown above."
                  : selectedIsCancelled
                    ? "This order was cancelled. No review is needed."
                    : selectedStage?.approved
                      ? "You approved this stage."
                      : selectedStage?.rejected
                        ? "You rejected this stage. Staff will upload a new image."
                        : "No image is waiting for your review right now."}
              </p>
            )}
          </div>
        </div>
      ) : null}

      {reviewOrder && reviewStage?.latestUpload ? (
        <ReviewModal
          key={`${reviewOrder.order_id}-${reviewStage.latestUpload.historyId}`}
          order={reviewOrder}
          imageUrl={reviewStage.latestUpload.url}
          note={reviewStage.latestUpload.note}
          onClose={() => setReviewId(null)}
          onReviewed={refresh}
        />
      ) : null}

      {messageOrderId !== null ? (
        <div className="tl-modal-backdrop" role="dialog" aria-modal="true">
          <div className="tl-modal po-chat-modal">
            <div className="tl-modal-head">
              <h2>Message Manager — Order #{messageOrderId}</h2>
              <button
                type="button"
                onClick={() => setMessageOrderId(null)}
                className="tl-button tl-button-ghost"
              >
                Close
              </button>
            </div>
            <ChatBox
              currentUserId={currentUserId}
              managers={managers}
              orderId={messageOrderId}
              showHeader={false}
            />
          </div>
        </div>
      ) : null}

      {cancelId !== null ? (
        <div className="tl-modal-backdrop" role="dialog" aria-modal="true">
          <div className="tl-modal po-confirm-modal">
            <h2>Cancel Order #{cancelId}?</h2>
            <p className="tl-modal-text">
              Are you sure you want to cancel Order #{cancelId}? This action
              cannot be undone.
            </p>
            {cancelMessage ? (
              <p
                className={`tl-modal-note ${
                  cancelMessage.type === "success" ? "is-success" : "is-error"
                }`}
              >
                {cancelMessage.text}
              </p>
            ) : null}
            <div className="tl-modal-row">
              <button
                type="button"
                disabled={cancelPending}
                onClick={() => {
                  setCancelId(null);
                  setCancelMessage(null);
                }}
                className="tl-button tl-button-ghost"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancelPending}
                onClick={async () => {
                  if (cancelId === null) return;
                  setCancelPending(true);
                  setCancelMessage(null);
                  const result = await cancelOrder(cancelId);
                  setCancelPending(false);
                  if (result.error) {
                    setCancelMessage({ type: "error", text: result.error });
                    return;
                  }
                  setCancelMessage({
                    type: "success",
                    text: "Order cancelled successfully.",
                  });
                  await refresh();
                  setTimeout(() => {
                    setCancelId(null);
                    setCancelMessage(null);
                  }, 1200);
                }}
                className="tl-button tl-button-danger"
              >
                {cancelPending ? "Cancelling..." : "Yes, Cancel Order"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
