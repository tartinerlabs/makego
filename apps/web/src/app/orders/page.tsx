import { buttonVariants } from "@heroui/react";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrdersOverview } from "./components/orders-overview";
import { OrdersSkeleton } from "./components/orders-skeleton";

export const metadata: Metadata = { title: "My orders" };

export default function MyOrdersPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pt-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <header className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl">My orders</h1>
          <p className="text-muted text-sm">
            Track prints from submission to collection.
          </p>
        </header>
        <Link href="/orders/new" className={buttonVariants()}>
          <Plus />
          New order
        </Link>
      </div>
      <Suspense fallback={<OrdersSkeleton />}>
        <OrdersOverview />
      </Suspense>
    </div>
  );
}
