import { buttonVariants } from "@heroui/react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrdersOverview } from "./_components/orders-overview";
import { OrdersSkeleton } from "./_components/orders-skeleton";

export const metadata: Metadata = { title: "My orders" };

export default function MyOrdersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
            My orders
          </h1>
          <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
            Track prints from submission to collection.
          </p>
        </div>
        <Link href="/orders/new" className={buttonVariants()}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            aria-hidden="true"
            className="size-4"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          New order
        </Link>
      </div>
      <Suspense fallback={<OrdersSkeleton />}>
        <OrdersOverview />
      </Suspense>
    </div>
  );
}
