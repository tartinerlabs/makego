"use client";

import type { MaterialId, NewRequestLine } from "@web/lib/data/types";
import { createContext, type ReactNode, use, useEffect, useState } from "react";

/**
 * A model in Saved. Models saved from a link have only a name, the site and
 * the link: nothing is fetched from the model sites, so size and estimates are
 * unknown and the Maker checks them from the link.
 */
export type SavedModel = {
  id: string;
  name: string;
  /** Where it came from, e.g. "Printables" or "label-holder.3mf". */
  source: string;
  /** Link to the model page, for models saved from a link. */
  url?: string;
  /** Tile colour when there is no photo (data, not a theme colour). */
  hex: string;
  image?: string;
  /** Known only for some models. */
  sizeMm?: [number, number, number];
  gramsEach?: number;
  minutesEach?: number;
  fileCount?: number;
};

export type CartLine = {
  modelId: string;
  /** The model as it was when added, so the line survives it leaving Saved. */
  model: SavedModel;
  material: MaterialId;
  colourId: string;
  qty: number;
  note?: string;
};

export type Pickup = { postalCode: string; area: string };

/** Longest model name, as in the app. */
export const MAX_NAME = 80;
export const MAX_QTY = 20;

/**
 * Loads a JSON value kept in this browser and saves every change back.
 * `isLoaded` stays false until the first read, so pages can wait instead of
 * flashing the empty state.
 */
function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState(initial);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored) setValue(JSON.parse(stored) as T);
    } catch {
      // A missing or unreadable value starts from `initial`.
    }
    setIsLoaded(true);
  }, [key]);

  const update = (next: (current: T) => T) =>
    setValue((current) => {
      const result = next(current);
      try {
        localStorage.setItem(key, JSON.stringify(result));
      } catch {}
      return result;
    });

  return [value, update, isLoaded] as const;
}

type CustomerStore = {
  isLoaded: boolean;
  /** Newest first. */
  saved: SavedModel[];
  /** Adds a model to Saved. Returns false when it was already there. */
  save: (model: SavedModel) => boolean;
  unsave: (modelId: string) => void;
  /** Puts a removed model back where it was (Undo). */
  restore: (model: SavedModel, index: number) => void;
  rename: (modelId: string, name: string) => void;
  cart: CartLine[];
  /** Adds a line, or replaces the line for the same model. */
  upsertLine: (line: CartLine) => void;
  setQty: (modelId: string, qty: number) => void;
  removeLine: (modelId: string) => void;
  clearCart: () => void;
  /** Unset until the customer gives a postal code. */
  pickup?: Pickup;
  setPickup: (pickup: Pickup) => void;
};

const CustomerContext = createContext<CustomerStore | null>(null);

/**
 * Saved, the cart and the pickup postal code live in this browser until
 * account sync is built, so they work before logging in, as in the app.
 */
export function CustomerStoreProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved, savedLoaded] = usePersisted<SavedModel[]>(
    "tinkroo:saved",
    [],
  );
  const [cart, setCart, cartLoaded] = usePersisted<CartLine[]>(
    "tinkroo:cart",
    [],
  );
  const [pickup, setPickup, pickupLoaded] = usePersisted<Pickup | null>(
    "tinkroo:pickup",
    null,
  );

  const store: CustomerStore = {
    isLoaded: savedLoaded && cartLoaded && pickupLoaded,
    saved,
    save: (model) => {
      if (saved.some((m) => m.id === model.id)) return false;
      setSaved((current) =>
        current.some((m) => m.id === model.id) ? current : [model, ...current],
      );
      return true;
    },
    unsave: (modelId) =>
      setSaved((current) => current.filter((m) => m.id !== modelId)),
    restore: (model, index) =>
      setSaved((current) =>
        current.some((m) => m.id === model.id)
          ? current
          : [...current.slice(0, index), model, ...current.slice(index)],
      ),
    rename: (modelId, name) => {
      const next = name.trim().slice(0, MAX_NAME).trim();
      if (!next) return;
      setSaved((current) =>
        current.map((m) => (m.id === modelId ? { ...m, name: next } : m)),
      );
    },
    cart,
    upsertLine: (line) =>
      setCart((current) =>
        current.some((l) => l.modelId === line.modelId)
          ? current.map((l) => (l.modelId === line.modelId ? line : l))
          : [...current, line],
      ),
    setQty: (modelId, qty) =>
      setCart((current) =>
        current.map((l) =>
          l.modelId === modelId
            ? { ...l, qty: Math.max(1, Math.min(MAX_QTY, qty)) }
            : l,
        ),
      ),
    removeLine: (modelId) =>
      setCart((current) => current.filter((l) => l.modelId !== modelId)),
    clearCart: () => setCart(() => []),
    pickup: pickup ?? undefined,
    setPickup: (next) => setPickup(() => next),
  };

  return <CustomerContext value={store}>{children}</CustomerContext>;
}

export function useCustomerStore() {
  const store = use(CustomerContext);
  if (!store)
    throw new Error(
      "useCustomerStore must be used inside CustomerStoreProvider",
    );
  return store;
}

/** The cart as the API takes it: size and estimates only when known. */
export const toRequestLines = (lines: CartLine[]): NewRequestLine[] =>
  lines.map(({ model, ...line }) => ({
    name: model.name,
    material: line.material,
    colourId: line.colourId,
    quantity: line.qty,
    sizeMm: model.sizeMm,
    gramsEach: model.gramsEach,
    minutesEach: model.minutesEach,
    fileCount: model.fileCount ?? 0,
    sourceUrl: model.url,
    note: line.note,
  }));

/** The cart's count in the navigation. Nothing when empty. */
export function CartCount() {
  const { cart } = useCustomerStore();
  return cart.length > 0 ? cart.length : null;
}
