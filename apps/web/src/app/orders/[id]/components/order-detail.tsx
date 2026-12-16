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
import { ModelLink } from "@web/components/model-link";
import { StatusChip } from "@web/components/status-chip";
import { getMyOrder, getOrderOptions, type Order } from "@web/lib/data";
import { formatDateTime, formatDimensions, formatSgd } from "@web/lib/format";
import { Check, Clock, Lock, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CancelOrderButton } from "./cancel-order-button";
import { ConfirmCollectedButton } from "./confirm-collected-button";
import { OrderBreadcrumbs } from "./order-breadcrumbs";
import { ReleasedNotice, WaitingNotice } from "./order-notices";
import { OrderProgress } from "./order-progress";

const HOUR = 60 * 60 * 1000;

const Num = ({ children }: { children: ReactNode }) => (
  <span className="tabular-nums">{children}</span>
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
  const waitingLong = order.status === "requested" && hoursWaiting >= 24;
  const options = waitingLong ? await getOrderOptions() : null;

  let notice: ReactNode = null;
  if (order.status === "released" && order.release) {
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
        {order.status === "requested" && !notice ? (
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
          {order.quote ? (
            <PriceCard quote={order.quote} name={order.owner?.name} />
          ) : null}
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
        <Check />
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
            <MapPin />
            <div>
              <p className="font-medium tabular-nums">
                {order.pickup.postalCode}
              </p>
              <p className="text-[13px] text-muted">{order.pickupArea}</p>
            </div>
          </div>
          {order.pickup.window ? (
            <div className="flex gap-3">
              <Clock />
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
        <Card.Footer className="flex-col gap-2">
          {order.handedOverAt && <ConfirmCollectedButton orderId={order.id} />}
          <ComingSoon label={`Message ${owner}`} />
        </Card.Footer>
      </Card>
    );
  }

  return (
    <Card aria-labelledby="pickup-h">
      <Card.Header className="flex-row items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-default">
          <MapPin />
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
            <Lock />
            Hidden until ready
          </span>
        </div>
      </Card.Header>
    </Card>
  );
}

function ModelCard({ order }: { order: Order }) {
  const sourceUrl = order.lines[0]?.sourceUrl;
  const { dimensionsMm } = order.file;
  const rows: { label: string; value: ReactNode }[] = [
    sourceUrl
      ? { label: "Link", value: <ModelLink url={sourceUrl} /> }
      : {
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
    // A model sent as a link has no size or estimates: the maker checks the link.
    ...(dimensionsMm
      ? [
          {
            label: "Size",
            value: (
              <span className="font-mono">
                {formatDimensions(dimensionsMm)}
              </span>
            ),
          },
        ]
      : []),
    ...(order.gramsEach !== undefined
      ? [
          {
            label: "Est. filament",
            value: <Num>{order.gramsEach * order.quantity} g</Num>,
          },
        ]
      : []),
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

function PriceCard({
  quote,
  name,
}: {
  quote: NonNullable<Order["quote"]>;
  name?: string;
}) {
  return (
    <Card aria-labelledby="price-h">
      <Card.Header>
        <Card.Title id="price-h" aria-level={2}>
          Price
        </Card.Title>
      </Card.Header>
      <Card.Content className="gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm text-muted">
            {name ? `${name}'s price` : "Maker's price"}
          </span>
          <span className="text-[22px] font-semibold tabular-nums">
            {formatSgd(quote.totalCents)}
          </span>
        </div>
        {quote.note ? (
          <div className="rounded-xl bg-background px-3.5 py-3 text-sm">
            <p className="mb-0.5 text-[13px] text-muted">
              Note from {name ?? "the Maker"}
            </p>
            <p>{quote.note}</p>
          </div>
        ) : null}
      </Card.Content>
    </Card>
  );
}
