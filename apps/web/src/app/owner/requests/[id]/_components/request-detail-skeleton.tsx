import { Card, Skeleton } from "@heroui/react";

/** Placeholder for a request while it loads. */
export function RequestDetailSkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading request</span>
      <Skeleton className="mb-3 h-4 w-48 rounded" />
      <div className="mb-6 space-y-2">
        <Skeleton className="h-8 w-64 max-w-full rounded-md" />
        <Skeleton className="h-4 w-96 max-w-full rounded" />
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <Card className="min-w-0 flex-[999_1_560px] gap-3">
          {["a", "b", "c", "d"].map((k) => (
            <div key={k} className="flex items-center gap-3">
              <Skeleton className="size-9 shrink-0 rounded-lg" />
              <Skeleton className="h-4 grow rounded" />
            </div>
          ))}
        </Card>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <Card className="gap-3">
            <Skeleton className="h-4 w-3/4 rounded" />
            <Skeleton className="h-4 w-2/3 rounded" />
            <Skeleton className="h-4 w-4/5 rounded" />
          </Card>
          <Card className="gap-3">
            <Skeleton className="h-10 rounded" />
            <Skeleton className="h-10 rounded-[10px]" />
            <Skeleton className="h-10 rounded-[10px]" />
          </Card>
        </div>
      </div>
    </div>
  );
}
