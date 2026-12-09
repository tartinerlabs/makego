import { Chip } from "@heroui/react";
import type { OrderStatus } from "@/lib/data/types";
import { STATUS_LABEL } from "@/lib/format";

const COLOR = {
  waiting: "default",
  claimed: "default",
  printing: "accent",
  ready: "success",
  collected: "default",
  cancelled: "default",
} as const;

/** The one status badge used on every list and detail page. */
export function StatusChip({ status }: { status: OrderStatus }) {
  const done = status === "collected" || status === "cancelled";
  return (
    <Chip color={COLOR[status]} variant={done ? "secondary" : "soft"} size="sm">
      {STATUS_LABEL[status]}
    </Chip>
  );
}
