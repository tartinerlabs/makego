import { Card, Skeleton } from "@heroui/react";

export function SubmittedSkeleton() {
  return (
    <Card className="gap-6" aria-busy="true">
      <Skeleton className="size-12 rounded-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-60 rounded-lg" />
        <Skeleton className="h-4 w-full rounded" />
      </div>
      <Skeleton className="h-[68px] rounded-xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-40 rounded" />
        <Skeleton className="h-4 w-full rounded" />
        <Skeleton className="h-4 w-5/6 rounded" />
        <Skeleton className="h-4 w-4/6 rounded" />
      </div>
    </Card>
  );
}
