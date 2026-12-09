import { Card, Skeleton } from "@heroui/react";

export function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <span className="sr-only">Loading orders</span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
        {["in-progress", "ready", "collected"].map((k) => (
          <Card key={k}>
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-7 w-8 rounded" />
          </Card>
        ))}
      </div>
      <Card className="gap-0 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 md:px-6">
          <Skeleton className="h-9 w-64 rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-64" />
        </div>
        <div className="flex flex-col">
          {[1, 2, 3, 4, 5].map((k) => (
            <div
              key={k}
              className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0 md:px-6"
            >
              <Skeleton className="size-10 shrink-0 rounded-xl" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-48 rounded" />
                <Skeleton className="h-3 w-28 rounded" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
