import { createContext, type ReactNode, use, useState } from "react";

import type { CartLine } from "@/data/types";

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
