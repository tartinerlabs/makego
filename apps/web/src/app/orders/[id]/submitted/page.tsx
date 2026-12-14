import type { Metadata } from "next";
import { Suspense } from "react";
import { SubmittedCard } from "./components/submitted-card";
import { SubmittedSkeleton } from "./components/submitted-skeleton";

export const metadata: Metadata = { title: "Order submitted" };

export default function OrderSubmittedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-[640px] md:pt-8">
      <Suspense fallback={<SubmittedSkeleton />}>
        <SubmittedCard params={params} />
      </Suspense>
    </div>
  );
}
