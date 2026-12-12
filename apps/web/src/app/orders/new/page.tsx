import { getOrderOptions } from "@web/lib/data";
import type { Metadata } from "next";
import { Suspense } from "react";
import { NewOrderFlow } from "./_components/new-order-flow";
import { NewOrderSkeleton } from "./_components/new-order-skeleton";

export const metadata: Metadata = { title: "New order" };

async function NewOrder() {
  const options = await getOrderOptions();
  return <NewOrderFlow options={options} />;
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={<NewOrderSkeleton />}>
      <NewOrder />
    </Suspense>
  );
}
