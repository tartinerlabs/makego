import { Card, Skeleton } from "@heroui/react";
import { BoardHeader } from "./board-header";

export function JobBoardSkeleton() {
  return (
    <>
      <BoardHeader
        subtitle={<Skeleton className="h-4 w-80 max-w-full rounded" />}
      >
        <Skeleton className="h-11 w-64 rounded-[10px]" />
      </BoardHeader>
      <p className="sr-only">Loading jobs</p>
      <div
        aria-hidden="true"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-4"
      >
        {["a", "b", "c", "d", "e", "f"].map((k) => (
          <Card key={k} className="gap-4">
            <div className="flex items-start gap-3.5">
              <Skeleton className="size-10 shrink-0 rounded-[10px]" />
              <div className="grow space-y-2">
                <Skeleton className="h-4 w-3/5 rounded" />
                <Skeleton className="h-3 w-2/5 rounded" />
              </div>
            </div>
            <Skeleton className="h-10 rounded-[10px]" />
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
