"use client";

import { Button, buttonVariants, Card, toast } from "@heroui/react";
import { EmptyState } from "@heroui-pro/react";
import {
  declineRequestAction,
  dismissRequestAction,
  undoDeclineRequestAction,
} from "@web/lib/actions";
import type { MakerPrices, ReadyOnOption, Request } from "@web/lib/data/types";
import { formatKm, formatMinutes } from "@web/lib/format";
import { Clock, Inbox, MapPin, Pause, Users } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState, useTransition } from "react";
import { AcceptRequestButton } from "./accept-request-button";
import { expiresIn, requestSize, requestSpec, sentTo } from "./request-format";

type Declined = { id: string; title: string };

type Shared = {
  readyOn: Record<string, ReadyOnOption[]>;
  postalCode: string;
  ownerArea: string;
  prices?: MakerPrices;
  now: number;
};

/** The Requests inbox: open requests, cleared cards, the decline undo bar and empty states. */
export function RequestBoard({
  requests,
  acceptingJobs,
  canGoLive,
  printer,
  declined,
  ...shared
}: Shared & {
  requests: Request[];
  acceptingJobs: boolean;
  /** The maker's printer model, for the empty state. */
  printer: string;
  /** Setup is finished, so Accept new requests can be turned on. */
  canGoLive: boolean;
  /** Set when the owner just declined from the request page. */
  declined?: Declined;
}) {
  const [lastDeclined, setLastDeclined] = useState(declined);
  const [isPending, startTransition] = useTransition();

  const undo = () => {
    if (!lastDeclined) return;
    startTransition(async () => {
      const result = await undoDeclineRequestAction(lastDeclined.id);
      setLastDeclined(undefined);
      if (!result.ok) toast.danger(result.error);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {lastDeclined && (
        <output className="flex items-center gap-3 rounded-xl border border-border bg-surface py-1.5 pr-2 pl-4">
          <span className="grow text-sm">
            You declined {lastDeclined.title}. The customer can still get it
            from the other makers they asked.
          </span>
          <Button variant="ghost" isPending={isPending} onPress={undo}>
            Undo
          </Button>
        </output>
      )}

      {requests.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-4">
          {requests.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              onDeclined={() => setLastDeclined({ id: r.id, title: r.title })}
              {...shared}
            />
          ))}
        </div>
      ) : acceptingJobs ? (
        <BoardEmpty
          icon={<Inbox />}
          title="No requests yet"
          body={`When a customer picks you for a model that fits your ${printer}, it shows here. You'll have 24 hours to accept. The first one may take a while.`}
          actions={[
            { label: "Edit printer", href: "/owner/onboarding?step=printer" },
            {
              label: "Edit filament in stock",
              href: "/owner/onboarding?step=filament",
            },
            {
              label: "Edit pickup area",
              href: "/owner/onboarding?step=pickup",
            },
          ]}
        />
      ) : (
        <BoardEmpty
          icon={<Pause />}
          title="You’re paused"
          body="Customers can’t pick you right now. Jobs you’ve accepted are in My jobs."
          actions={[
            canGoLive
              ? { label: "Accept new requests", href: "/owner/profile" }
              : { label: "Finish setup", href: "/owner/onboarding" },
          ]}
        />
      )}
    </div>
  );
}

function RequestCard({
  request: r,
  readyOn,
  postalCode,
  ownerArea,
  prices,
  now,
  onDeclined,
}: Shared & { request: Request; onDeclined: () => void }) {
  const [isPending, startTransition] = useTransition();
  const cleared = r.state === "cleared";
  const expiry = expiresIn(r.expiresAt, now);

  const decline = () =>
    startTransition(async () => {
      const result = await declineRequestAction(r.id);
      if (result.ok) onDeclined();
      else toast.danger(result.error);
    });

  const dismiss = () =>
    startTransition(async () => {
      const result = await dismissRequestAction(r.id);
      if (!result.ok) toast.danger(result.error);
    });

  return (
    <Card
      aria-label={r.title}
      variant={cleared ? "transparent" : "default"}
      className="min-h-[260px] gap-4"
    >
      <Card.Header className="flex-row items-start gap-3.5">
        <span
          aria-hidden="true"
          className={`size-10 shrink-0 rounded-[10px] border border-border ${cleared ? "bg-default" : ""}`}
          style={
            cleared ? undefined : { backgroundColor: r.lines[0]?.colour.hex }
          }
        />
        <div className="min-w-0 grow">
          <Card.Title className={cleared ? "text-muted" : undefined}>
            {cleared ? (
              r.title
            ) : (
              <Link
                href={`/owner/requests/${r.id}`}
                className="hover:underline"
              >
                {r.title}
              </Link>
            )}
          </Card.Title>
          <Card.Description className="tabular-nums">
            {requestSpec(r)}
          </Card.Description>
        </div>
        {!cleared && (
          <span
            className={`flex items-center gap-1 text-[13px] whitespace-nowrap tabular-nums ${expiry.soon ? "text-warning" : "text-default-soft-foreground"}`}
          >
            <Clock aria-hidden="true" className="size-3.5 shrink-0" />
            {expiry.text}
          </span>
        )}
      </Card.Header>

      {cleared ? (
        <Card.Footer className="mt-auto">
          <output className="flex w-full items-center gap-3 rounded-[10px] bg-default px-3.5 py-3">
            <span className="grow text-sm">
              <span className="block font-medium">
                {r.clearedBy === "customer_cancelled"
                  ? "The customer cancelled this order"
                  : "Another maker accepted this first"}
              </span>
              <span className="block text-[13px] text-default-soft-foreground">
                It's no longer open. Nothing changes for you.
              </span>
            </span>
            <Button variant="outline" isPending={isPending} onPress={dismiss}>
              Dismiss
            </Button>
          </output>
        </Card.Footer>
      ) : (
        <>
          <Card.Content className="gap-4">
            <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-[10px] bg-background px-3 py-2.5 text-[13px] text-default-soft-foreground tabular-nums">
              {r.grams !== undefined && <span>{r.grams} g</span>}
              {r.minutes !== undefined && (
                <span>{formatMinutes(r.minutes)}</span>
              )}
              <span>{requestSize(r)}</span>
            </div>
            <ul className="flex flex-col gap-1.5 text-sm text-default-soft-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted">
              <li className="flex items-center gap-2">
                <MapPin aria-hidden="true" />
                <span>
                  Customer in {r.customerArea} ·{" "}
                  <span className="tabular-nums">{formatKm(r.distanceKm)}</span>
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Users aria-hidden="true" />
                <span>{sentTo(r.otherOwners)}</span>
              </li>
            </ul>
          </Card.Content>
          <Card.Footer className="mt-auto grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              fullWidth
              aria-label={`Decline ${r.title}`}
              isPending={isPending}
              onPress={decline}
            >
              Decline
            </Button>
            <AcceptRequestButton
              request={r}
              readyOn={readyOn[r.id] ?? []}
              postalCode={postalCode}
              ownerArea={ownerArea}
              prices={prices}
              now={now}
              label="Accept"
              fullWidth
            />
          </Card.Footer>
        </>
      )}
    </Card>
  );
}

function BoardEmpty({
  icon,
  title,
  body,
  actions,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  actions: { label: string; href: string }[];
}) {
  return (
    <Card className="p-0">
      <EmptyState size="lg">
        <EmptyState.Header>
          <EmptyState.Media variant="icon">{icon}</EmptyState.Media>
          <EmptyState.Title>{title}</EmptyState.Title>
          <EmptyState.Description className="max-w-[380px]">
            {body}
          </EmptyState.Description>
        </EmptyState.Header>
        <EmptyState.Content className="flex flex-wrap justify-center gap-2">
          {actions.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className={buttonVariants({
                variant: actions.length > 1 ? "outline" : "primary",
              })}
            >
              {a.label}
            </Link>
          ))}
        </EmptyState.Content>
      </EmptyState>
    </Card>
  );
}
