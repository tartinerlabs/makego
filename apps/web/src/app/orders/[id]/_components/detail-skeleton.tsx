import { Card, Skeleton } from "@heroui/react";

export function DetailSkeleton() {
  return (
    <output aria-busy="true" aria-label="Loading order" className="block">
      <div className="mb-3 flex h-5 items-center">
        <Skeleton className="h-3.5 w-36 rounded" />
      </div>
      <div className="mb-7 flex flex-wrap items-center gap-3">
        <Skeleton className="h-[30px] w-48 rounded-lg md:h-[34.5px] md:w-64" />
        <Skeleton className="h-6 w-20 rounded-full" />
        <span className="grow" />
        <Skeleton className="my-[3px] h-3.5 w-40 rounded" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Progress */}
          <Card>
            <Card.Header>
              <Skeleton className="my-1 h-4 w-20 rounded" />
            </Card.Header>
            <Card.Content className="gap-3.5">
              {[1, 2, 3, 4, 5].map((k) => (
                <div key={k} className="flex items-start gap-3">
                  <Skeleton className="size-5 shrink-0 rounded-full" />
                  <div className="flex flex-col">
                    <Skeleton className="my-1 h-4 w-40 rounded" />
                    <Skeleton className="my-1 h-3 w-28 rounded" />
                  </div>
                </div>
              ))}
            </Card.Content>
          </Card>
          {/* Pickup */}
          <Card>
            <Card.Header className="flex-row items-start gap-3">
              <Skeleton className="size-11 shrink-0 rounded-xl" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="my-1 h-4 w-40 rounded" />
                <Skeleton className="h-3.5 w-full max-w-md rounded" />
                <Skeleton className="mt-2 h-3 w-28 rounded" />
              </div>
            </Card.Header>
          </Card>
        </div>
        <aside className="flex min-w-0 flex-col gap-6">
          {/* Model */}
          <Card>
            <Card.Header>
              <Skeleton className="my-1 h-4 w-16 rounded" />
            </Card.Header>
            <Card.Content className="gap-2.5">
              {[1, 2, 3, 4, 5, 6].map((k) => (
                <div key={k} className="flex h-5 items-center justify-between">
                  <Skeleton className="h-3.5 w-20 rounded" />
                  <Skeleton className="h-3.5 w-24 rounded" />
                </div>
              ))}
            </Card.Content>
          </Card>
        </aside>
      </div>
    </output>
  );
}
