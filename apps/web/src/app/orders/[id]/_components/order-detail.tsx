import {
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertRoot,
  AlertTitle,
  AvatarFallback,
  AvatarRoot,
  Button,
  buttonVariants,
  Card,
  Chip,
} from "@heroui/react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { StatusChip } from "@/components/status-chip";
import { getMyOrder, getOrderOptions, type Order } from "@/lib/data";
import { formatDateTime, formatDimensions } from "@/lib/format";
import { CancelOrderButton } from "./cancel-order-button";
import { OrderBreadcrumbs } from "./order-breadcrumbs";
import { ReleasedNotice, WaitingNotice } from "./order-notices";
import { OrderProgress } from "./order-progress";

const HOUR = 60 * 60 * 1000;

const Num = ({ children }: { children: ReactNode }) => (
  <span className="tabular-nums">{children}</span>
);

const PinIcon = ({ className }: { className: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    strokeWidth="1.75"
    className={className}
  >
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);

const ComingSoon = ({ label }: { label: string }) => (
  <Button variant="outline" fullWidth isDisabled>
    {label}
    <Chip size="sm">Coming soon</Chip>
  </Button>
);

export async function OrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getMyOrder(id);
  if (!order) notFound();

  // Read after the data so the time is per request, not prerendered
  const hoursWaiting = Math.floor(
    (Date.now() - new Date(order.createdAt).getTime()) / HOUR,
  );
  const waitingLong =
    order.status === "waiting" && !order.release && hoursWaiting >= 24;
  const options = waitingLong ? await getOrderOptions() : null;

  let notice: ReactNode = null;
  if (order.status === "waiting" && order.release) {
    notice = (
      <ReleasedNotice
        orderId={order.id}
        title={order.title}
        ownerName={order.release.ownerName}
        reason={order.release.reason}
        releasedAt={formatDateTime(order.release.at)}
      />
    );
  } else if (waitingLong && options) {
    notice = (
      <WaitingNotice
        orderId={order.id}
        title={order.title}
        hoursWaiting={hoursWaiting}
        area={order.pickupArea}
        moreOwners={Math.max(
          0,
          options.ownersInRange.km10 - options.ownersInRange[order.travel],
        )}
        canWiden={order.travel !== "km10"}
      />
    );
  }

  return (
    <>
      <OrderBreadcrumbs id={order.id} />
      <div className="mb-7 flex flex-wrap items-center gap-3">
        <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] md:text-[30px]">
          {order.title}
        </h1>
        <StatusChip status={order.status} />
        <span className="grow" />
        <span className="text-[13px] text-muted">
          Ordered <Num>{formatDateTime(order.createdAt)}</Num>
        </span>
        {order.status === "waiting" && !notice ? (
          <CancelOrderButton orderId={order.id} title={order.title} />
        ) : null}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {order.status === "collected" ? (
            <CollectedCard order={order} />
          ) : null}
          {order.status === "cancelled" ? (
            <CancelledAlert order={order} />
          ) : null}
          {notice}
          <OrderProgress order={order} />
          <PickupCard order={order} />
        </div>
        <aside className="flex min-w-0 flex-col gap-6">
          <ModelCard order={order} />
          {order.owner ? <OwnerCard owner={order.owner} /> : null}
        </aside>
      </div>
    </>
  );
}

function CollectedCard({ order }: { order: Order }) {
  const at = order.events.findLast((e) => e.status === "collected")?.at;
  const owner = order.owner?.name ?? "the owner";
  return (
    <Card
      role="status"
      aria-labelledby="done-h"
      className="items-center gap-2.5 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          strokeWidth="2.5"
          className="size-7"
        >
          <path d="M5 12l5 5L20 7" />
        </svg>
      </span>
      <h2 id="done-h" className="text-[22px] font-semibold tracking-[-0.02em]">
        Collected
      </h2>
      <p className="text-default-soft-foreground">
        You picked up your {order.title.toLowerCase()} from {owner}
        {at ? (
          <>
            {" "}
            on <Num>{formatDateTime(at)}</Num>
          </>
        ) : null}
        .
      </p>
      <p className="text-[13px] text-muted">
        {order.owner ? `${order.owner.name}'s` : "The owner's"} address is
        hidden again.
      </p>
      <div className="mt-2 grid w-full max-w-md gap-2 sm:grid-cols-2">
        <Link
          href="/orders/new"
          className={buttonVariants({ fullWidth: true })}
        >
          Print this again
        </Link>
        <ComingSoon label="Report a problem" />
      </div>
    </Card>
  );
}

function CancelledAlert({ order }: { order: Order }) {
  const at = order.events.findLast((e) => e.status === "cancelled")?.at;
  return (
    <AlertRoot>
      <AlertIndicator />
      <AlertContent>
        <AlertTitle>This order was cancelled</AlertTitle>
        <AlertDescription>
          {at ? (
            <>
              Cancelled <Num>{formatDateTime(at)}</Num>.{" "}
            </>
          ) : null}
          It's no longer on the job board.{" "}
          <Link href="/orders/new" className="link">
            Start a new order
          </Link>
        </AlertDescription>
      </AlertContent>
    </AlertRoot>
  );
}

function PickupCard({ order }: { order: Order }) {
  if (order.status === "collected" || order.status === "cancelled") return null;

  if (order.status === "ready" && order.pickup) {
    const owner = order.owner?.name ?? "The owner";
    return (
      <Card aria-labelledby="pickup-h">
        <Card.Header>
          <Card.Title id="pickup-h" aria-level={2}>
            Pickup details
          </Card.Title>
        </Card.Header>
        <Card.Content className="gap-3">
          <div className="flex gap-3">
            <PinIcon className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium">{order.pickup.address}</p>
              <p className="text-[13px] text-muted">{order.pickupArea}</p>
            </div>
          </div>
          {order.pickup.window ? (
            <div className="flex gap-3">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                strokeWidth="1.75"
                className="mt-0.5 size-5 shrink-0"
              >
                <circle cx="12" cy="12" r="8.5" />
                <path d="M12 7.5V12l3 2" />
              </svg>
              <div>
                <p className="font-medium tabular-nums">
                  {order.pickup.window}
                </p>
                <p className="text-[13px] text-muted">
                  {owner} will be home in this window
                </p>
              </div>
            </div>
          ) : null}
          {order.collectionCode ? (
            <div className="rounded-xl bg-background p-4 text-center">
              <p className="text-[13px] text-muted">Show this code at pickup</p>
              <p className="mt-0.5 font-mono text-[32px] font-medium tracking-[0.18em] tabular-nums">
                {order.collectionCode}
              </p>
            </div>
          ) : null}
        </Card.Content>
        <Card.Footer>
          <ComingSoon label={`Message ${owner}`} />
        </Card.Footer>
      </Card>
    );
  }

  return (
    <Card aria-labelledby="pickup-h">
      <Card.Header className="flex-row items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-default">
          <PinIcon className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <Card.Title id="pickup-h" aria-level={2}>
            Pickup in {order.pickupArea}
          </Card.Title>
          <Card.Description>
            The exact address and a pickup window appear here once your order is
            ready to collect.
          </Card.Description>
          <span className="mt-2 flex items-center gap-1.5 text-[13px] text-muted">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              strokeWidth="1.75"
              className="size-3.5"
            >
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Hidden until ready
          </span>
        </div>
      </Card.Header>
    </Card>
  );
}

function ModelCard({ order }: { order: Order }) {
  const rows: { label: string; value: ReactNode }[] = [
    {
      label: "File",
      value: <span className="break-all">{order.file.name}</span>,
    },
    { label: "Material", value: order.material.toUpperCase() },
    {
      label: "Colour",
      value: (
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-3 shrink-0 rounded-full border border-border"
            style={{ backgroundColor: order.colour.hex }}
          />
          {order.colour.name}
        </span>
      ),
    },
    { label: "Quantity", value: <Num>{order.quantity}</Num> },
    {
      label: "Size",
      value: (
        <span className="font-mono">
          {formatDimensions(order.file.dimensionsMm)}
        </span>
      ),
    },
    {
      label: "Est. filament",
      value: <Num>{order.gramsEach * order.quantity} g</Num>,
    },
  ];

  return (
    <Card aria-labelledby="model-h">
      <Card.Header>
        <Card.Title id="model-h" aria-level={2}>
          Model
        </Card.Title>
      </Card.Header>
      <Card.Content className="gap-3">
        <dl className="grid grid-cols-2 gap-y-2.5 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="contents">
              <dt className="text-muted">{r.label}</dt>
              <dd className="text-right">{r.value}</dd>
            </div>
          ))}
        </dl>
        {order.notes ? (
          <div className="rounded-xl bg-background px-3.5 py-3 text-sm">
            <p className="mb-0.5 text-[13px] text-muted">Your notes</p>
            <p>{order.notes}</p>
          </div>
        ) : null}
      </Card.Content>
    </Card>
  );
}

function OwnerCard({ owner }: { owner: NonNullable<Order["owner"]> }) {
  return (
    <Card aria-labelledby="owner-h">
      <Card.Header>
        <Card.Title id="owner-h" aria-level={2}>
          Printer owner
        </Card.Title>
      </Card.Header>
      <Card.Content className="flex-row items-center gap-3">
        <AvatarRoot className="size-11">
          <AvatarFallback>{owner.initials}</AvatarFallback>
        </AvatarRoot>
        <div>
          <p className="font-medium">{owner.name}</p>
          <p className="text-[13px] text-muted">
            {owner.area} · {owner.printer} · <Num>{owner.printsDone}</Num>{" "}
            prints
          </p>
        </div>
      </Card.Content>
    </Card>
  );
}
