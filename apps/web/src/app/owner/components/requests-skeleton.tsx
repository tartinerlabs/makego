import { Card, Skeleton } from "@heroui/react";

/** Placeholder for the Requests grid while it loads. */
export function RequestsSkeleton() {
  return (
    <>
      <p className="sr-only">Loading requests</p>
      <div
        aria-hidden="true"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-4"
      >
        {["a", "b", "c", "d"].map((k) => (
          <Card key={k} className="min-h-[260px] gap-4">
            <div className="flex items-start gap-3.5">
              <Skeleton className="size-10 shrink-0 rounded-[10px]" />
              <div className="grow space-y-2">
                <Skeleton className="h-4 w-3/5 rounded" />
                <Skeleton className="h-3 w-2/5 rounded" />
              </div>
            </div>
            <Skeleton className="h-10 rounded-[10px]" />
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-1/2 rounded" />
              <Skeleton className="h-3.5 w-2/5 rounded" />
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2">
              <Skeleton className="h-10 rounded-[10px]" />
              <Skeleton className="h-10 rounded-[10px]" />
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
