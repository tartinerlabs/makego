import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton } from "./components/detail-skeleton";
import { OrderDetail } from "./components/order-detail";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="pt-6">
      <Suspense fallback={<DetailSkeleton />}>
        <OrderDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
