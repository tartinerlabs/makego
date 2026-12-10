import { Chip } from "heroui-native";

import { statusLabel } from "@/data/mock";
import type { OrderStatus } from "@/data/types";

const colorFor = {
  requested: "default",
  expired: "warning",
  released: "warning",
  accepted: "accent",
  printing: "accent",
  ready: "success",
  collected: "default",
} as const;

export function StatusChip({ status }: { status: OrderStatus }) {
  return (
    <Chip
      size="sm"
      variant={status === "collected" ? "tertiary" : "soft"}
      color={colorFor[status]}
    >
      <Chip.Label>{statusLabel[status]}</Chip.Label>
    </Chip>
  );
}
