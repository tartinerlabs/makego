"use client";

import { Alert, Button, Card, Chip, toast } from "@heroui/react";
import { type ReactNode, useState, useTransition } from "react";
import { changeTravelAction } from "@/lib/actions";
import { CancelOrderButton } from "./cancel-order-button";

function NoticeHeader({
  id,
  icon,
  iconClassName,
  title,
  children,
}: {
  id: string;
  icon: ReactNode;
  iconClassName: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card.Header className="flex-row items-start gap-3">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${iconClassName}`}
      >
        {icon}
      </span>
      <div className="flex min-w-0 flex-col">
        <Card.Title id={id} aria-level={2}>
          {title}
        </Card.Title>
        <Card.Description>{children}</Card.Description>
      </div>
    </Card.Header>
  );
}

const chevron = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="size-[18px] shrink-0 text-muted"
  >
    <path d="M9 5l7 7-7 7" />
  </svg>
);

/** Shown when a waiting order has had no claim for over 24 hours. */
export function WaitingNotice({
  orderId,
  title,
  hoursWaiting,
  area,
  moreOwners,
  canWiden,
}: {
  orderId: string;
  title: string;
  hoursWaiting: number;
  area: string;
  /** Extra owners in range at 10 km, compared with the current range. */
  moreOwners: number;
  canWiden: boolean;
}) {
  const [dismissed, setDismissed] = useState(false);
  const [widened, setWidened] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (dismissed) return null;

  function widen() {
    startTransition(async () => {
      const result = await changeTravelAction(orderId, "km10");
      // The page refreshes on failure too and may drop this notice, so report
      // the error as a toast rather than inline
      if (result.ok) setWidened(true);
      else toast.danger(result.error);
    });
  }

  return (
    <Card aria-labelledby="wait-h">
      <NoticeHeader
        id="wait-h"
        title="Not claimed yet"
        iconClassName="bg-warning-soft text-warning-soft-foreground"
        icon={
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            aria-hidden="true"
            className="size-5"
          >
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
          </svg>
        }
      >
        It's been on the board for{" "}
        <span className="tabular-nums">{hoursWaiting} h</span>. No owner near{" "}
        {area} has claimed it yet.
      </NoticeHeader>
      <Card.Content className="gap-2">
        <span className="text-[13px] font-medium text-muted">
          Ways to get it claimed sooner
        </span>
        {canWiden ? (
          <Button
            variant="outline"
            fullWidth
            isPending={isPending}
            onPress={widen}
            className="h-auto justify-start py-3 text-left"
          >
            <span className="flex-1">
              <span className="block font-medium">Travel up to 10 km</span>
              <span className="block text-[13px] font-normal text-muted">
                <span className="tabular-nums">{moreOwners}</span> more{" "}
                {moreOwners === 1 ? "owner" : "owners"} in range
              </span>
            </span>
            {chevron}
          </Button>
        ) : null}
        <Button
          variant="outline"
          fullWidth
          isDisabled
          className="h-auto justify-start py-3 text-left"
        >
          <span className="flex flex-1 items-center gap-2">
            <span className="font-medium">Change the colour</span>
            <Chip size="sm">Coming soon</Chip>
          </span>
          {chevron}
        </Button>
        <div aria-live="polite" className="empty:hidden">
          {widened ? (
            <Alert status="success">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>
                  Owners up to 10 km away can now claim it.
                </Alert.Title>
              </Alert.Content>
            </Alert>
          ) : null}
        </div>
      </Card.Content>
      <Card.Footer className="gap-2">
        <Button variant="outline" fullWidth onPress={() => setDismissed(true)}>
          Keep waiting
        </Button>
        <CancelOrderButton orderId={orderId} title={title} fullWidth />
      </Card.Footer>
    </Card>
  );
}

/** Shown when an owner released the order back to the job board. */
export function ReleasedNotice({
  orderId,
  title,
  ownerName,
  reason,
  releasedAt,
}: {
  orderId: string;
  title: string;
  ownerName: string;
  reason: string;
  /** Pre-formatted date and time. */
  releasedAt: string;
}) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <Card aria-labelledby="rel-h">
      <NoticeHeader
        id="rel-h"
        title="Back on the job board"
        iconClassName="bg-default text-foreground"
        icon={
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="size-5"
          >
            <path d="M4 12a8 8 0 0 1 13.7-5.6L20 9" />
            <path d="M20 4v5h-5" />
            <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15" />
            <path d="M4 20v-5h5" />
          </svg>
        }
      >
        {ownerName} couldn't finish this and released it on{" "}
        <span className="tabular-nums">{releasedAt}</span>. Your file and
        options haven't changed, and other owners can claim it now.
      </NoticeHeader>
      <Card.Content className="rounded-xl bg-background px-3.5 py-3 text-sm">
        <p className="text-[13px] text-muted">{ownerName}'s reason</p>
        <p>{reason}</p>
      </Card.Content>
      <Card.Footer className="gap-2">
        <Button fullWidth onPress={() => setDismissed(true)}>
          Keep it listed
        </Button>
        <CancelOrderButton orderId={orderId} title={title} fullWidth />
      </Card.Footer>
    </Card>
  );
}
