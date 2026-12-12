import { colours } from "@mobile/data/mock";
import { toAppOrder } from "@mobile/data/orders";
import type { CartLine, Order } from "@mobile/data/types";
import { useTRPC } from "@mobile/lib/trpc";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NewRequestLine as RequestLine } from "@web/lib/data/types";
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

// Orders come from the API (apps/web). Actions reject with a message to show.

type OrdersStore = {
  orders: Order[];
  /** True until the first load finishes. */
  isPending: boolean;
  /** Set when loading failed; "UNAUTHORIZED" when no one is logged in. */
  error?: { code?: string; message: string };
  refetch: () => void;
  /** Sends the cart as one request to the chosen makers. Returns the new order's id. */
  send: (lines: RequestLine[], ownerIds: string[]) => Promise<string>;
  cancel: (orderId: string) => Promise<void>;
  /** The customer confirms they collected every piece. */
  confirmCollected: (orderId: string) => Promise<void>;
  /** Sends an expired or released order to new makers (next round). */
  resend: (orderId: string, ownerIds: string[]) => Promise<void>;
  /** Refreshes unread counts after the chat was opened. */
  markRead: (orderId: string) => void;
  sendMessage: (orderId: string, text: string) => Promise<void>;
  /** Adds every line that came from a saved model back to the cart. Returns how many were added. */
  reorder: (orderId: string) => number;
};

const OrdersContext = createContext<OrdersStore | null>(null);

/** Mutations return a result instead of throwing; turn failures into errors. */
const orThrow = (result: { ok: true } | { ok: false; error: string }) => {
  if (!result.ok) throw new Error(result.error);
};

export function OrdersProvider({ children }: { children: ReactNode }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const cart = useCart();
  const list = useQuery(trpc.orders.list.queryOptions());
  const orders = (list.data ?? []).flatMap((o) => toAppOrder(o) ?? []);
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: trpc.orders.pathKey() });
  const sendOrder = useMutation(trpc.orders.send.mutationOptions());
  const chooseAgain = useMutation(trpc.orders.chooseAgain.mutationOptions());
  const cancelOrder = useMutation(trpc.orders.cancel.mutationOptions());
  const postMessage = useMutation(trpc.orders.sendMessage.mutationOptions());
  const collectOrder = useMutation(
    trpc.orders.confirmCollected.mutationOptions(),
  );

  const store: OrdersStore = {
    orders,
    isPending: list.isPending,
    error: list.error
      ? { code: list.error.data?.code, message: list.error.message }
      : undefined,
    refetch: () => list.refetch(),
    send: async (lines, ownerIds) => {
      const result = await sendOrder.mutateAsync({ lines, ownerIds });
      if (!result.ok) throw new Error(result.error);
      await refresh();
      return result.data.id;
    },
    cancel: async (orderId) => {
      orThrow(await cancelOrder.mutateAsync({ id: orderId }));
      await refresh();
    },
    confirmCollected: async (orderId) => {
      orThrow(await collectOrder.mutateAsync({ id: orderId }));
      await refresh();
    },
    resend: async (orderId, ownerIds) => {
      orThrow(await chooseAgain.mutateAsync({ id: orderId, ownerIds }));
      await refresh();
    },
    markRead: () => {
      refresh();
    },
    sendMessage: async (orderId, text) => {
      orThrow(await postMessage.mutateAsync({ id: orderId, text }));
      await refresh();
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
