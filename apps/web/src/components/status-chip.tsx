import { Chip } from "@heroui/react";
import type { OrderStatus } from "@web/lib/data/types";
import { STATUS_LABEL } from "@web/lib/format";

const COLOR = {
  requested: "default",
  expired: "warning",
  released: "default",
  accepted: "default",
  printing: "accent",
  ready: "success",
  collected: "default",
  cancelled: "default",
} as const;

/** The one status badge used on every list and detail page. */
export function StatusChip({ status }: { status: OrderStatus }) {
  return (
    <Chip color={COLOR[status]} variant="soft" size="sm">
      {STATUS_LABEL[status]}
    </Chip>
  );
}
