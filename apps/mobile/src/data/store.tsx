import {
  CHOOSE_AGAIN_STEP,
  colours,
  orders as initialOrders,
} from "@mobile/data/mock";
import type { CartLine, Order } from "@mobile/data/types";
import { createContext, type ReactNode, use, useState } from "react";

// In-memory cart so the mock flow is clickable. Replaced by the API later.

type CartStore = {
  lines: CartLine[];
  upsert: (line: CartLine) => void;
  setQty: (modelId: string, qty: number) => void;
  remove: (modelId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartStore | null>(null);

const initialLines: CartLine[] = [
  { modelId: "organiser", material: "PLA", colourId: "charcoal", qty: 1 },
  { modelId: "shelf", material: "PLA", colourId: "sand", qty: 2 },
  { modelId: "label", material: "PETG", colourId: "charcoal", qty: 6 },
];

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState(initialLines);

  const store: CartStore = {
    lines,
    upsert: (line) =>
      setLines((current) => {
        const exists = current.some((l) => l.modelId === line.modelId);
        return exists
          ? current.map((l) => (l.modelId === line.modelId ? line : l))
          : [...current, line];
      }),
    setQty: (modelId, qty) =>
      setLines((current) =>
        current.map((l) =>
          l.modelId === modelId
            ? { ...l, qty: Math.max(1, Math.min(20, qty)) }
            : l,
        ),
      ),
    remove: (modelId) =>
      setLines((current) => current.filter((l) => l.modelId !== modelId)),
    clear: () => setLines([]),
  };

  return <CartContext value={store}>{children}</CartContext>;
}

export function useCart() {
  const store = use(CartContext);
  if (!store) throw new Error("useCart must be used inside CartProvider");
  return store;
}

// In-memory orders so chat and choosing owners again are clickable.

type OrdersStore = {
  orders: Order[];
  /** Removes the order. */
  cancel: (orderId: string) => void;
  /** Sends an expired or released order to new makers (next round). */
  resend: (orderId: string, ownerIds: string[]) => void;
  /** Clears the unread count and the "new" divider in the chat. */
  markRead: (orderId: string) => void;
  sendMessage: (orderId: string, text: string) => void;
  /** Adds every line that came from a saved model back to the cart. Returns how many were added. */
  reorder: (orderId: string) => number;
};

const OrdersContext = createContext<OrdersStore | null>(null);

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState(initialOrders);
  const cart = useCart();

  const update = (orderId: string, change: (order: Order) => Order) =>
    setOrders((current) =>
      current.map((order) => (order.id === orderId ? change(order) : order)),
    );

  const store: OrdersStore = {
    orders,
    cancel: (orderId) =>
      setOrders((current) => current.filter((order) => order.id !== orderId)),
    resend: (orderId, ownerIds) =>
      update(orderId, (order) => {
        const pieces = order.lines.reduce((sum, line) => sum + line.qty, 0);
        return {
          ...order,
          status: "requested",
          round: (order.round ?? 1) + 1,
          candidates: ownerIds.map((ownerId) => ({
            ownerId,
            state: "waiting",
          })),
          askedBefore: [...(order.askedBefore ?? []), ...ownerIds],
          sentAt: "today at 14:10",
          expiresIn: "24 h",
          expiresAt: "Thu 11 Dec, 14:10",
          summary: `${plural(order.lines.length, "model")} · ${plural(pieces, "piece")} · Sent to ${plural(ownerIds.length, "maker")} · 24 h left`,
          timeline: order.timeline.map((step) =>
            step.label === CHOOSE_AGAIN_STEP
              ? { label: "Sent to new makers", date: "10 Dec, 14:10" }
              : step,
          ),
        };
      }),
    markRead: (orderId) =>
      update(orderId, (order) => ({
        ...order,
        unread: 0,
        chat: order.chat && {
          ...order.chat,
          messages: order.chat.messages.filter((m) => m.kind !== "divider"),
        },
      })),
    sendMessage: (orderId, text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      update(orderId, (order) =>
        order.chat && order.chat.state !== "deleted"
          ? {
              ...order,
              chat: {
                ...order.chat,
                messages: [
                  ...order.chat.messages,
                  {
                    id: `m${Date.now()}`,
                    kind: "mine",
                    text: trimmed,
                    time: "Now",
                  },
                ],
              },
            }
          : order,
      );
    },
    reorder: (orderId) => {
      const order = orders.find((o) => o.id === orderId);
      let added = 0;
      for (const line of order?.lines ?? []) {
        const colourId = colours.find((c) => c.name === line.colour)?.id;
        if (!line.modelId || !colourId) continue;
        cart.upsert({
          modelId: line.modelId,
          material: line.material,
          colourId,
          qty: line.qty,
        });
        added += 1;
      }
      return added;
    },
  };

  return <OrdersContext value={store}>{children}</OrdersContext>;
}

export function useOrders() {
  const store = use(OrdersContext);
  if (!store) throw new Error("useOrders must be used inside OrdersProvider");
  return store;
}
