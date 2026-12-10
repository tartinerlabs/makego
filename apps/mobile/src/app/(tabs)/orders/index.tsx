import { Button, Host } from "@expo/ui";
import { Link, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Card,
  PressableFeedback,
  Typography,
  useThemeColor,
} from "heroui-native";
import { Badge, EmptyState, Segment } from "heroui-native-pro";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { ModelTile } from "@/components/model-tile";
import { StatusChip } from "@/components/status-chip";
import { statusLabel } from "@/data/mock";
import { useOrders } from "@/data/store";
import type { Order } from "@/data/types";

type Filter = "all" | "active" | "collected";

const activeStatuses: Order["status"][] = [
  "requested",
  "expired",
  "released",
  "accepted",
  "printing",
  "ready",
];

function unreadLabel(count: number) {
  return `${count} unread ${count === 1 ? "message" : "messages"}`;
}

function TileStack({ lines }: { lines: Order["lines"] }) {
  if (lines.length === 1) {
    return (
      <View className="w-14 flex-row items-center">
        <ModelTile hex={lines[0].hex} size={40} />
      </View>
    );
  }

  return (
    <View className="w-14 flex-row items-center">
      {lines.slice(0, 3).map((line, index) => (
        <View
          key={`${line.name}-${index}`}
          className={
            index === 0
              ? "rounded-xl border-2 border-surface"
              : "-ml-5 rounded-xl border-2 border-surface"
          }
        >
          <ModelTile hex={line.hex} size={28} />
        </View>
      ))}
    </View>
  );
}

function OrderRow({ order }: { order: Order }) {
  const mutedColor = useThemeColor("muted");
  const label = [
    order.title,
    statusLabel[order.status],
    order.summary,
    order.unread ? unreadLabel(order.unread) : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Link
      href={{ pathname: "/orders/[orderId]", params: { orderId: order.id } }}
      asChild
    >
      <PressableFeedback accessibilityRole="button" accessibilityLabel={label}>
        <Card className="flex-row items-center gap-3">
          <TileStack lines={order.lines} />
          <View className="min-w-0 flex-1 gap-0.5">
            <Typography weight="medium">{order.title}</Typography>
            <Typography.Paragraph type="body-sm" color="muted">
              {order.summary}
            </Typography.Paragraph>
          </View>
          <View className="items-end gap-1.5">
            <StatusChip status={order.status} />
            {order.unread ? (
              <View
                accessible
                accessibilityLabel={unreadLabel(order.unread)}
                className="flex-row items-center gap-1"
              >
                <SymbolView
                  name="bubble.left"
                  size={14}
                  tintColor={mutedColor}
                />
                <Badge size="sm">
                  <Badge.Label className="font-mono">
                    {order.unread}
                  </Badge.Label>
                </Badge>
              </View>
            ) : null}
          </View>
        </Card>
      </PressableFeedback>
    </Link>
  );
}

export default function OrdersScreen() {
  const [filter, setFilter] = useState<Filter>("all");
  const { orders } = useOrders();
  const mutedColor = useThemeColor("muted");
  const accentColor = useThemeColor("accent");
  const router = useRouter();

  if (orders.length === 0) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="flex-grow justify-center p-4"
      >
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <SymbolView name="shippingbox" size={26} tintColor={mutedColor} />
            </EmptyState.Media>
            <EmptyState.Title>No orders yet</EmptyState.Title>
            <EmptyState.Description>
              Upload a 3D model or paste a link, and a printer owner near you
              prints it. Your orders show up here.
            </EmptyState.Description>
          </EmptyState.Header>
          <EmptyState.Content>
            <Host matchContents seedColor={accentColor}>
              <Button
                variant="filled"
                label="Start an order"
                onPress={() => router.push("/saved")}
              />
            </Host>
          </EmptyState.Content>
        </EmptyState>
      </ScrollView>
    );
  }

  const visible = orders.filter((order) => {
    if (filter === "active") return activeStatuses.includes(order.status);
    if (filter === "collected") return order.status === "collected";
    return true;
  });

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="bg-background"
      contentContainerClassName="p-4 gap-4"
    >
      <Segment
        value={filter}
        onValueChange={(value) => setFilter(value as Filter)}
      >
        <Segment.Group accessibilityLabel="Filter orders">
          <Segment.Indicator />
          <Segment.Item value="all">
            <Segment.Label>All</Segment.Label>
          </Segment.Item>
          <Segment.Item value="active">
            <Segment.Label>Active</Segment.Label>
          </Segment.Item>
          <Segment.Item value="collected">
            <Segment.Label>Collected</Segment.Label>
          </Segment.Item>
        </Segment.Group>
      </Segment>
      {visible.length === 0 ? (
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Title>
              {filter === "collected"
                ? "No collected orders yet"
                : "No active orders"}
            </EmptyState.Title>
            <EmptyState.Description>
              {filter === "collected"
                ? "Orders you've picked up show up here."
                : "Orders waiting for an owner, printing or ready to collect show up here."}
            </EmptyState.Description>
          </EmptyState.Header>
        </EmptyState>
      ) : (
        <View className="gap-2.5">
          {visible.map((order) => (
            <OrderRow key={order.id} order={order} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
