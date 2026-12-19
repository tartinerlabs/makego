import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton } from "./components/detail-skeleton";
import { OrderDetail } from "./components/order-detail";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({
  params,
  searchParams,
}: PageProps<"/dashboard/orders/[id]">) {
  return (
    <div className="pt-6">
      <Suspense fallback={<DetailSkeleton />}>
        <OrderDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
