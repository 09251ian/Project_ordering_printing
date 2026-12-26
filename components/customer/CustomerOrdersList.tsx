/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { cancelOrder } from "@/app/actions/customer-orders";
import { markOrderMessagesRead } from "@/app/actions/messages";
import { ChatBox } from "@/components/customer/ChatBox";
import { MessageCircle } from "lucide-react";
import { NewOrderModal } from "@/components/customer/NewOrderModal";
import { OrderProgressModal } from "@/components/customer/OrderProgressModal";
import { ReviewModal } from "@/components/customer/ReviewModal";
import { usePolling } from "@/components/usePolling";
import { formatPeso, orderDateTime, prettyStatus } from "@/lib/staff-ui";
import { QUANTITY_STATUSES, getStageState } from "@/lib/workflow";
import type {
  ChatManager,
  CustomerPollOrder,
  FabricRecord,
  ProductRecord,
} from "@/lib/types";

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

function footerStatus(order: CustomerPollOrder): {
  text: string;
  className: string;
} {
  if (order.status === "CANCELLED") {
    return { text: "Cancelled", className: "bg-red-50 text-red-700" };
  }
  if (order.status === "FINISHED") {
    return { text: "Completed", className: "bg-green-50 text-green-700" };
  }
  if (order.accepted_by_id !== null) {
    if (order.is_started) {
      return {
        text: `Under Process — ${prettyStatus(order.status)} by ${
          order.accepted_by_name ?? "Staff"
        }`,
        className: "bg-amber-50 text-amber-800",
      };
    }
    return {
      text: `Accepted by ${order.accepted_by_name ?? "Staff"} (${
        order.accepted_by_role ?? "STAFF"
      })`,
      className: "bg-gray-100 text-gray-700",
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
    return { text, className: "bg-blue-50 text-blue-700" };
  }
  return {
    text: prettyStatus(order.status),
    className: "bg-gray-100 text-gray-700",
  };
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
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [messageOrderId, setMessageOrderId] = useState<number | null>(null);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelMessage, setCancelMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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

  function openMessages(orderId: number) {
    setMessageOrderId(orderId);
    void (async () => {
      await markOrderMessagesRead(orderId);
      await refreshUnread();
    })();
  }

  if (orders.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 text-center text-sm text-zinc-500 shadow-sm">
          <p>You have no orders yet.</p>
          <NewOrderModal products={products} fabrics={fabrics} />
        </div>
      </>
    );
  }

  const selectedOrder =
    orders.find((order) => order.order_id === selectedId) ?? null;
  const selectedHistory = selectedOrder ? selectedOrder.history : [];

  const reviewOrder =
    orders.find((order) => order.order_id === reviewId) ?? null;
  const reviewHistory = reviewOrder ? reviewOrder.history : [];
  const reviewStage =
    reviewOrder ? getStageState(reviewHistory, reviewOrder.status) : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {orders.map((order) => {
          const footer = footerStatus(order);
          const stage = getStageState(order.history, order.status);
          const canReview =
            stage.pendingReview &&
            stage.latestUpload !== null &&
            !QUANTITY_STATUSES.includes(order.status);
          const canCancel =
            order.status === "APPROVED" &&
            order.accepted_by_id === null &&
            !order.is_started;
          return (
            <div
              key={order.order_id}
              className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setSelectedId(order.order_id)}
                className="flex w-full cursor-pointer flex-col text-left"
              >
                <div className="mb-3 flex h-40 items-center justify-center overflow-hidden rounded-lg bg-gray-50">
                  {order.image_url ? (
                    <img
                      src={order.image_url}
                      alt={`Customer design for order ${order.order_id}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <p className="px-3 text-center text-sm text-zinc-500">
                      No customer design
                    </p>
                  )}
                </div>

                <div className="mb-1 flex items-start justify-between gap-2">
                  <p className="font-bold">Order #{order.order_id}</p>
                  <span className="shrink-0 rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {statusBadge(order)}
                  </span>
                </div>

                <p className="text-sm text-zinc-700">{order.customer_name}</p>
                <p className="text-sm text-zinc-600">
                  {order.item_summary || "No item details"}
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  {formatPeso(order.total_amount)} • {orderDateTime(order)}
                </p>

                <p
                  className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${footer.className}`}
                >
                  {footer.text}
                </p>
              </button>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openMessages(order.order_id)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                  aria-label={`Message manager about order ${order.order_id}`}
                  title="Message manager"
                >
                  <MessageCircle className="h-4 w-4" />
                  {unreadOrderIds.has(order.order_id) ? (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-600" />
                  ) : null}
                </button>
                {canCancel ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelMessage(null);
                      setCancelId(order.order_id);
                    }}
                    className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Cancel Order
                  </button>
                ) : null}
              </div>

              {canReview ? (
                <button
                  type="button"
                  onClick={() => setReviewId(order.order_id)}
                  className="mt-2 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Review
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {selectedOrder ? (
        <OrderProgressModal
          key={`${selectedOrder.order_id}-${selectedOrder.status}-${selectedHistory.length}`}
          order={selectedOrder}
          history={selectedHistory}
          onClose={() => setSelectedId(null)}
          onReview={() => setReviewId(selectedOrder.order_id)}
        />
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold">
                Message Manager — Order #{messageOrderId}
              </h2>
              <button
                type="button"
                onClick={() => setMessageOrderId(null)}
                className="rounded-lg border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100"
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h2 className="mb-3 text-base font-bold">
              Cancel Order #{cancelId}?
            </h2>
            <p className="mb-4 text-sm text-zinc-600">
              Are you sure you want to cancel Order #{cancelId}?
            </p>
            {cancelMessage ? (
              <p
                className={`mb-3 rounded-lg px-3 py-2 text-sm ${
                  cancelMessage.type === "success"
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {cancelMessage.text}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={cancelPending}
                onClick={() => {
                  setCancelId(null);
                  setCancelMessage(null);
                }}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-100 disabled:opacity-50"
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
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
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
