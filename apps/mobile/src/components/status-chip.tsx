import { statusLabel } from "@mobile/data/mock";
import type { OrderStatus } from "@mobile/data/types";
import { Chip } from "heroui-native";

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
