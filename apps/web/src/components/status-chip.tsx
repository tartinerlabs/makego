import { Chip } from "@heroui/react";
import type { OrderStatus } from "@web/lib/data/types";
import { STATUS_LABEL } from "@web/lib/format";

const COLOR = {
  requested: "default",
  expired: "warning",
  released: "default",
  accepted: "default",
  printing: "default",
  ready: "success",
  collected: "default",
  cancelled: "default",
} as const;

/** The one status badge used on every list and detail page. */
export function StatusChip({ status }: { status: OrderStatus }) {
  const done =
    status === "collected" || status === "cancelled" || status === "released";
  return (
    <Chip
      color={COLOR[status]}
      variant="soft"
      size="sm"
      className={
        status === "printing"
          ? "bg-printing-soft text-printing-soft-foreground"
          : done
            ? "border border-separator bg-surface text-muted"
            : undefined
      }
    >
      {STATUS_LABEL[status]}
    </Chip>
  );
}
