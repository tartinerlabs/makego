import { colours, models } from "@mobile/data/mock";
import { toAppOrder } from "@mobile/data/orders";
import type {
  CartLine,
  Order,
  Rating,
  ReportReason,
  SavedModel,
} from "@mobile/data/types";
import { linkedModel, parseModelLink } from "@mobile/lib/model-link";
import { useTRPC } from "@mobile/lib/trpc";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NewRequestLine as RequestLine } from "@web/lib/data/types";
import * as SecureStore from "expo-secure-store";
import Storage from "expo-sqlite/kv-store";
import { createContext, type ReactNode, use, useEffect, useState } from "react";

/**
 * Loads a JSON value kept on this phone and saves every change back.
 * `isLoaded` stays false until the first read finishes, so screens can wait
 * instead of flashing the empty state.
 */
function usePersisted<T>(
  key: string,
  initial: T,
  storage: {
    getItemAsync: (key: string) => Promise<string | null>;
    setItemAsync: (key: string, value: string) => Promise<void>;
  } = Storage,
) {
  const [value, setValue] = useState(initial);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    storage
      .getItemAsync(key)
      .then((stored) => {
        if (active && stored) setValue(JSON.parse(stored) as T);
      })
      // A missing or unreadable value starts from `initial`.
      .catch(() => {})
      .finally(() => active && setIsLoaded(true));
    return () => {
      active = false;
    };
  }, [key, storage]);

  const update = (next: (current: T) => T) =>
    setValue((current) => {
      const result = next(current);
      storage.setItemAsync(key, JSON.stringify(result)).catch(() => {});
      return result;
    });

  return [value, update, isLoaded] as const;
}

// Saved models live on this phone, so they work before logging in. Each entry
// is kept whole: a linked model is only its name, site and link.

type SavedStore = {
  /** Newest first. */
  models: SavedModel[];
  /** False until the saved list has been read from this phone. */
  isLoaded: boolean;
  /** Adds a model to Saved. Returns false when it was already there. */
  add: (model: SavedModel) => boolean;
  remove: (modelId: string) => void;
  /** Puts a removed model back where it was (Undo). */
  restore: (model: SavedModel, index: number) => void;
  /** Renames a saved model, up to 80 characters. A blank name is ignored. */
  rename: (modelId: string, name: string) => void;
  /** Sets the photo of a saved model, e.g. one picked for a link. */
  setImage: (modelId: string, image: string) => void;
  /** Empties Saved. Only the developer screen uses it. */
  clear: () => void;
  has: (modelId: string) => boolean;
  /** Finds a model by id: Saved first, then the sample and ordered models. */
  get: (modelId: string) => SavedModel | undefined;
};

const SavedContext = createContext<SavedStore | null>(null);

/** Longest model name, as when pasting a link. */
const MAX_NAME = 80;

export function SavedProvider({ children }: { children: ReactNode }) {
  // A new key: the old "saved-models" held ids of mock models only.
  const [saved, setSaved, isLoaded] = usePersisted<SavedModel[]>(
    "saved-models-v2",
    [],
  );

  const store: SavedStore = {
    models: saved,
    isLoaded,
    add: (model) => {
      if (saved.some((m) => m.id === model.id)) return false;
      setSaved((current) =>
        current.some((m) => m.id === model.id) ? current : [model, ...current],
      );
      return true;
    },
    remove: (modelId) =>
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
    setImage: (modelId, image) =>
      setSaved((current) =>
        current.map((m) => (m.id === modelId ? { ...m, image } : m)),
      ),
    clear: () => setSaved(() => []),
    has: (modelId) => saved.some((m) => m.id === modelId),
    get: (modelId) =>
      saved.find((m) => m.id === modelId) ??
      models.find((m) => m.id === modelId),
  };

  return <SavedContext value={store}>{children}</SavedContext>;
}

export function useSaved() {
  const store = use(SavedContext);
  if (!store) throw new Error("useSaved must be used inside SavedProvider");
  return store;
}

// The pickup postal code, asked for the first time the customer chooses makers.
// Kept on this phone, encrypted in the Keychain/Keystore, until the profile
// API exists.

type Profile = { postalCode: string; area: string };

type ProfileStore = {
  /** Unset until the customer gives a postal code. */
  profile?: Profile;
  isLoaded: boolean;
  setPostalCode: (postalCode: string, area: string) => void;
  /** Forgets the postal code, e.g. after logging out or deleting the account. */
  clear: () => void;
};

const ProfileContext = createContext<ProfileStore | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile, isLoaded] = usePersisted<Profile | null>(
    "profile",
    null,
    SecureStore,
  );

  const store: ProfileStore = {
    profile: profile ?? undefined,
    isLoaded,
    setPostalCode: (postalCode, area) =>
      setProfile(() => ({ postalCode, area })),
    clear: () => setProfile(() => null),
  };

  return <ProfileContext value={store}>{children}</ProfileContext>;
}

export function useProfile() {
  const store = use(ProfileContext);
  if (!store) throw new Error("useProfile must be used inside ProfileProvider");
  return store;
}

// In-memory cart so the mock flow is clickable. Replaced by the API later.

type CartStore = {
  lines: CartLine[];
  upsert: (line: CartLine) => void;
  setQty: (modelId: string, qty: number) => void;
  remove: (modelId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartStore | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  // A new customer starts with an empty cart; models come in from Saved.
  const [lines, setLines] = useState<CartLine[]>([]);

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
  send: (
    lines: RequestLine[],
    ownerIds: string[],
    postalCode: string,
  ) => Promise<string>;
  cancel: (orderId: string) => Promise<void>;
  /** The customer confirms they collected every piece. */
  confirmCollected: (orderId: string) => Promise<void>;
  /** Sends an expired or released order to new makers (next round). */
  resend: (
    orderId: string,
    ownerIds: string[],
    postalCode: string,
  ) => Promise<void>;
  /** Refreshes unread counts after the chat was opened. */
  markRead: (orderId: string) => void;
  /** Text, a photo (an image data URL), or both. */
  sendMessage: (orderId: string, text: string, photo?: string) => Promise<void>;
  /** Rates the maker of a collected order, once. */
  rate: (orderId: string, rating: Rating) => Promise<void>;
  /** Opens Stripe payment for the maker's price plus the fee; the server sets the amount. */
  startPayment: (
    orderId: string,
  ) => Promise<{ clientSecret: string; publishableKey: string }>;
  /** Re-reads the payment from Stripe once PaymentSheet closes. True when paid. */
  confirmPayment: (orderId: string) => Promise<boolean>;
  /** Turns down the maker's price, back to choosing makers. */
  declinePrice: (orderId: string) => Promise<void>;
  report: (
    orderId: string,
    reason: ReportReason,
    details?: string,
  ) => Promise<void>;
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
  const saved = useSaved();
  const list = useQuery(trpc.orders.list.queryOptions());
  const orders = (list.data ?? []).flatMap(
    (o) => toAppOrder(o, saved.models) ?? [],
  );
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: trpc.orders.pathKey() });
  const sendOrder = useMutation(trpc.orders.send.mutationOptions());
  const chooseAgain = useMutation(trpc.orders.chooseAgain.mutationOptions());
  const cancelOrder = useMutation(trpc.orders.cancel.mutationOptions());
  const postMessage = useMutation(trpc.orders.sendMessage.mutationOptions());
  const rateOrder = useMutation(trpc.orders.rate.mutationOptions());
  const collectOrder = useMutation(
    trpc.orders.confirmCollected.mutationOptions(),
  );
  const startOrderPayment = useMutation(
    trpc.orders.startPayment.mutationOptions(),
  );
  const confirmOrderPayment = useMutation(
    trpc.orders.confirmPayment.mutationOptions(),
  );
  const declineOrderPrice = useMutation(
    trpc.orders.declinePrice.mutationOptions(),
  );
  const reportOrder = useMutation(trpc.orders.report.mutationOptions());

  const store: OrdersStore = {
    orders,
    isPending: list.isPending,
    error: list.error
      ? { code: list.error.data?.code, message: list.error.message }
      : undefined,
    refetch: () => list.refetch(),
    send: async (lines, ownerIds, postalCode) => {
      const result = await sendOrder.mutateAsync({
        lines,
        ownerIds,
        postalCode,
      });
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
    resend: async (orderId, ownerIds, postalCode) => {
      orThrow(
        await chooseAgain.mutateAsync({ id: orderId, ownerIds, postalCode }),
      );
      await refresh();
    },
    markRead: () => {
      refresh();
    },
    sendMessage: async (orderId, text, photo) => {
      orThrow(
        await postMessage.mutateAsync({
          id: orderId,
          text: text.trim() || undefined,
          photo,
        }),
      );
      await refresh();
    },
    rate: async (orderId, rating) => {
      orThrow(await rateOrder.mutateAsync({ id: orderId, ...rating }));
      await refresh();
    },
    startPayment: async (orderId) => {
      const result = await startOrderPayment.mutateAsync({ id: orderId });
      if (!result.ok) {
        await refresh();
        throw new Error(result.error);
      }
      return result.data;
    },
    confirmPayment: async (orderId) => {
      const result = await confirmOrderPayment.mutateAsync({ id: orderId });
      await refresh();
      if (!result.ok) throw new Error(result.error);
      return result.data.paid;
    },
    declinePrice: async (orderId) => {
      orThrow(await declineOrderPrice.mutateAsync({ id: orderId }));
      await refresh();
    },
    report: async (orderId, reason, details) => {
      orThrow(
        await reportOrder.mutateAsync({
          id: orderId,
          reason,
          details: details?.trim() || undefined,
        }),
      );
      await refresh();
    },
    reorder: (orderId) => {
      const order = orders.find((o) => o.id === orderId);
      let added = 0;
      for (const line of order?.lines ?? []) {
        const colourId = colours.find((c) => c.name === line.colour)?.id;
        // The saved model it came from, else the link it was sent with.
        const link = line.url ? parseModelLink(line.url) : null;
        const model =
          (line.modelId ? saved.get(line.modelId) : undefined) ??
          (link ? linkedModel(link, line.name) : undefined);
        if (!model || !colourId) continue;
        cart.upsert({
          modelId: model.id,
          model,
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
