import { Card, Skeleton } from "@heroui/react";

/** Placeholder for the grouped job list while it loads. */
export function JobGroupsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Loading your jobs</span>
      {[2, 1].map((rows, group) => (
        <Card
          // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder
          key={group}
          className="gap-0 overflow-hidden p-0"
        >
          <div className="border-b border-border px-6 py-4">
            <Skeleton className="h-5 w-40 rounded-md" />
          </div>
          {Array.from({ length: rows }, (_, row) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder
              key={row}
              className="flex items-center gap-3 border-b border-border px-6 py-3.5 last:border-b-0"
            >
              <Skeleton className="size-10 shrink-0 rounded-[10px]" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-48 max-w-full rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
}
