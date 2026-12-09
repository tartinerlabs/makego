import { Card, Skeleton } from "@heroui/react";

/** Step 1 layout while order options load. */
export function NewOrderSkeleton() {
  return (
    <div aria-busy="true">
      <div className="mb-7">
        <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
          New order
        </h1>
        <p className="mt-1 text-sm text-muted md:mt-1.5 md:text-[15px]">
          Upload a model and choose how it's printed. A printer owner near you
          picks it up.
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
        <Card className="gap-4 border border-border md:p-6">
          <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
          <Skeleton className="h-64 rounded-xl" />
        </Card>
        <Card className="gap-4 border border-border md:p-6">
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-4 w-24 rounded" />
          <div className="flex gap-2">
            {["a", "b", "c", "d", "e", "f"].map((k) => (
              <Skeleton key={k} className="size-10 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-10 rounded-lg" />
        </Card>
      </div>
    </div>
  );
}
