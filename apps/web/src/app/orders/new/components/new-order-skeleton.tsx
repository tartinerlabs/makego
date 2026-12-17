import { Card, Skeleton } from "@heroui/react";

/** Step 1 layout while order options load. */
export function NewOrderSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 pt-4"
    >
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl">New order</h1>
        <p className="text-muted text-sm">
          Upload a model and choose how it's printed. A Maker near you picks it
          up.
        </p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card className="gap-4">
            <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
            <Skeleton className="h-64 rounded-xl" />
          </Card>
          <Card className="gap-4">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </Card>
        </div>
        <Card className="gap-4">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-10 rounded-lg" />
        </Card>
      </div>
    </div>
  );
}
