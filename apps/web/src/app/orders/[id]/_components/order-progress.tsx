"use client";

import { Card } from "@heroui/react";
import {
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineRoot,
} from "@heroui-pro/react";
import type { ReactNode } from "react";
import type { Order, OrderStatus } from "@/lib/data";
import { formatDateTime, formatDay } from "@/lib/format";

type StepState = "done" | "current" | "upcoming" | "stopped";

type Step = {
  key: string;
  title: string;
  state: StepState;
  at?: string;
  detail?: ReactNode;
};

const RANK: Partial<Record<OrderStatus, number>> = {
  waiting: 0,
  claimed: 1,
  printing: 2,
  ready: 3,
  collected: 4,
};

const TIMELINE_STATUS = {
  done: "default",
  current: "current",
  upcoming: "muted",
  stopped: "muted",
} as const;

const Num = ({ children }: { children: ReactNode }) => (
  <span className="tabular-nums">{children}</span>
);

function steps(order: Order): Step[] {
  const lastAt = (s: OrderStatus) =>
    order.events.findLast((e) => e.status === s)?.at;
  const owner = order.owner?.name;
  const list: Step[] = [
    {
      key: "submitted",
      title: "Submitted",
      state: "done",
      at: order.events[0]?.at ?? order.createdAt,
    },
  ];

  if (order.release) {
    list.push({
      key: "released",
      title: `Claimed by ${order.release.ownerName}, then released`,
      state: "stopped",
      at: order.release.at,
    });
  }

  if (order.status === "cancelled") {
    list.push({
      key: "cancelled",
      title: "Cancelled",
      state: "stopped",
      at: lastAt("cancelled"),
    });
    return list;
  }

  const rank = RANK[order.status] ?? 0;
  const state = (r: number): StepState =>
    r < rank || order.status === "collected"
      ? "done"
      : r === rank
        ? "current"
        : "upcoming";
  const reached = (r: number) => state(r) !== "upcoming";

  if (order.status === "waiting") {
    list.push({
      key: "waiting",
      title: "Waiting for an owner",
      state: "current",
    });
  }

  list.push({
    key: "claimed",
    title: owner && reached(1) ? `Claimed by ${owner}` : "Claimed",
    state: state(1),
    at: reached(1) ? lastAt("claimed") : undefined,
  });

  const printingAt = reached(2) ? lastAt("printing") : undefined;
  list.push({
    key: "printing",
    title: "Printing",
    state: state(2),
    detail:
      state(2) === "current" ? (
        <>
          {printingAt ? (
            <p className="text-[13px] text-muted">
              Started <Num>{formatDateTime(printingAt)}</Num>
            </p>
          ) : null}
          <p className="mt-0.5 text-[13px] text-muted">
            {owner ?? "The owner"} marks it ready when it's done.
          </p>
        </>
      ) : undefined,
    at: state(2) === "current" ? undefined : printingAt,
  });

  list.push({
    key: "ready",
    title: "Ready to collect",
    state: state(3),
    at: reached(3) ? lastAt("ready") : undefined,
    detail:
      !reached(3) && owner && order.expectedReadyOn ? (
        <p className="text-[13px] text-muted">
          {owner} expects <Num>{formatDay(order.expectedReadyOn)}</Num>
        </p>
      ) : undefined,
  });

  list.push({
    key: "collected",
    title: "Collected",
    state: state(4),
    at: reached(4) ? lastAt("collected") : undefined,
  });

  return list;
}

const check = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="size-3"
  >
    <path d="M5 12l5 5L20 7" />
  </svg>
);

const cross = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    aria-hidden="true"
    className="size-2.5"
  >
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export function OrderProgress({ order }: { order: Order }) {
  return (
    <Card aria-labelledby="progress-h">
      <Card.Header>
        <Card.Title id="progress-h" aria-level={2}>
          Progress
        </Card.Title>
      </Card.Header>
      <Card.Content>
        <TimelineRoot size="sm">
          {steps(order).map((step) => (
            <TimelineItem key={step.key} status={TIMELINE_STATUS[step.state]}>
              <TimelineMarker aria-hidden="true">
                {step.state === "done" ? check : null}
                {step.state === "stopped" ? cross : null}
              </TimelineMarker>
              <TimelineContent>
                <p
                  className={
                    step.state === "upcoming" || step.state === "stopped"
                      ? "font-medium text-muted"
                      : "font-medium"
                  }
                >
                  {step.title}
                </p>
                {step.at ? (
                  <p className="text-[13px] text-muted">
                    <Num>{formatDateTime(step.at)}</Num>
                  </p>
                ) : null}
                {step.detail}
              </TimelineContent>
            </TimelineItem>
          ))}
        </TimelineRoot>
      </Card.Content>
    </Card>
  );
}
