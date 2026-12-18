import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersOverview } from "./components/orders-overview";
import { OrdersSkeleton } from "./components/orders-skeleton";

export const metadata: Metadata = { title: "Orders" };

export default function MyOrdersPage() {
  return (
    <div className="flex flex-col gap-6 pt-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl">Orders</h1>
        <p className="text-muted text-sm">
          Track each order from request to collection.
        </p>
      </header>
      <Suspense fallback={<OrdersSkeleton />}>
        <OrdersOverview />
      </Suspense>
    </div>
  );
}
