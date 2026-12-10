import { Button, Host, Text } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { Stack, useLocalSearchParams } from "expo-router";
import {
  Alert,
  Avatar,
  Card,
  Chip,
  ListGroup,
  Surface,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { ProgressBar, Timeline } from "heroui-native-pro";
import { Platform, ScrollView, View } from "react-native";

import { ModelTile } from "@/components/model-tile";
import { StatusChip } from "@/components/status-chip";
import { formatMinutes, orders, owners } from "@/data/mock";
import type { OrderStatus } from "@/data/types";

const currentStep: Record<OrderStatus, number> = {
  requested: 0,
  expired: 0,
  released: 0,
  accepted: 1,
  printing: 2,
  ready: 3,
  collected: 4,
};

/** Length of a request's window, in hours, for the expiry bar. */
const REQUEST_WINDOW_HOURS = 24;

const plural = (count: number, word: string) =>
  `${word}${count === 1 ? "" : "s"}`;

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { toast } = useToast();
  const accent = useThemeColor("accent");
  const danger = useThemeColor("danger");
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="p-4"
      >
        <Stack.Screen options={{ title: "Order" }} />
        <Typography.Paragraph color="muted">
          We couldn't find this order.
        </Typography.Paragraph>
      </ScrollView>
    );
  }

  const comingSoon = (label: string) =>
    toast.show({ label: `${label} is coming soon` });

  const models = order.lines.length;
  const pieces = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const materials = [...new Set(order.lines.map((line) => line.material))].join(
    " and ",
  );
  const step = currentStep[order.status];
  const owner = order.owner;
  const ownerFirstName = owner?.name.replace(/\s+\S\.$/, "");
  const hasPickup =
    owner &&
    order.pickup &&
    ["accepted", "printing", "ready"].includes(order.status);
  const hoursLeft = Number.parseInt(order.expiresIn ?? "0", 10);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="bg-background"
      contentContainerClassName="p-4 gap-6"
    >
      <Stack.Screen
        options={{
          title: order.code,
          headerTitleStyle: { fontFamily: "GeistMono_400Regular" },
        }}
      />

      <View className="items-start gap-2">
        <StatusChip status={order.status} />
        <Typography.Heading type="h3">{order.title}</Typography.Heading>
        <Typography.Paragraph color="muted">
          <Typography color="muted" className="font-mono">
            {models}
          </Typography>{" "}
          {plural(models, "model")} ·{" "}
          <Typography color="muted" className="font-mono">
            {pieces}
          </Typography>{" "}
          {plural(pieces, "piece")} · {materials}
        </Typography.Paragraph>
      </View>

      {order.status === "requested" && order.candidates ? (
        <Card>
          <Card.Body className="gap-4">
            <View className="gap-1">
              <Card.Title>
                Request sent to{" "}
                <Typography weight="medium" className="font-mono text-lg">
                  {order.candidates.length}
                </Typography>{" "}
                {plural(order.candidates.length, "owner")}
              </Card.Title>
              <Card.Description>
                Sent {order.sentAt}. Each of them can print all{" "}
                <Typography color="muted" className="font-mono">
                  {models}
                </Typography>{" "}
                {plural(models, "model")}. The first to accept prints the whole
                order.
              </Card.Description>
            </View>

            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Typography weight="medium">
                  Expires in{" "}
                  <Typography weight="medium" className="font-mono">
                    {order.expiresIn}
                  </Typography>
                </Typography>
                <Typography color="muted" className="font-mono">
                  {order.expiresAt}
                </Typography>
              </View>
              <ProgressBar
                value={hoursLeft}
                maxValue={REQUEST_WINDOW_HOURS}
                size="sm"
                accessibilityLabel={`Time left on this request: ${hoursLeft} hours`}
              >
                <ProgressBar.Track>
                  <ProgressBar.Fill />
                </ProgressBar.Track>
              </ProgressBar>
            </View>

            <ListGroup
              variant="secondary"
              accessibilityLabel="Owners you asked"
            >
              {order.candidates.map((candidate) => {
                const candidateOwner = owners.find(
                  (o) => o.id === candidate.ownerId,
                );
                if (!candidateOwner) return null;
                const declined = candidate.state === "declined";
                return (
                  <ListGroup.Item key={candidate.ownerId}>
                    <ListGroup.ItemPrefix>
                      <Avatar size="sm" alt={candidateOwner.name}>
                        <Avatar.Fallback>
                          {candidateOwner.initials}
                        </Avatar.Fallback>
                      </Avatar>
                    </ListGroup.ItemPrefix>
                    <ListGroup.ItemContent>
                      <ListGroup.ItemTitle>
                        {candidateOwner.name}
                      </ListGroup.ItemTitle>
                      <ListGroup.ItemDescription>
                        {candidateOwner.area} ·{" "}
                        <Typography
                          type="body-sm"
                          color="muted"
                          className="font-mono"
                        >
                          {candidateOwner.distance}
                        </Typography>
                      </ListGroup.ItemDescription>
                      {candidate.note ? (
                        <ListGroup.ItemDescription>
                          "{candidate.note}"
                        </ListGroup.ItemDescription>
                      ) : null}
                    </ListGroup.ItemContent>
                    <ListGroup.ItemSuffix>
                      <Chip
                        size="sm"
                        variant={declined ? "tertiary" : "soft"}
                        color={declined ? "danger" : "default"}
                      >
                        <Chip.Label>
                          {declined ? "Declined" : "Waiting"}
                        </Chip.Label>
                      </Chip>
                    </ListGroup.ItemSuffix>
                  </ListGroup.Item>
                );
              })}
            </ListGroup>

            <Typography.Paragraph type="body-sm" color="muted">
              If no one accepts by then, you can choose up to{" "}
              <Typography type="body-sm" color="muted" className="font-mono">
                5
              </Typography>{" "}
              other owners.
            </Typography.Paragraph>

            <Host
              matchContents={{ vertical: true }}
              seedColor={danger}
              style={{ width: "100%" }}
            >
              <Button
                variant="outlined"
                onPress={() => comingSoon("Cancelling an order")}
              >
                <Text
                  style={{ width: "100%" }}
                  modifiers={
                    Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                  }
                >
                  Cancel order
                </Text>
              </Button>
            </Host>
          </Card.Body>
        </Card>
      ) : null}

      {order.status === "released" && order.releasedBy ? (
        <View className="gap-3">
          <Alert status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Released by {order.releasedBy}</Alert.Title>
              <Alert.Description>
                Choose owners again to get this order printed.
              </Alert.Description>
            </Alert.Content>
          </Alert>
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
          >
            <Button
              variant="filled"
              onPress={() => comingSoon("Choosing owners again")}
            >
              <Text
                style={{ width: "100%" }}
                modifiers={
                  Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                }
              >
                Choose owners again
              </Text>
            </Button>
          </Host>
        </View>
      ) : null}

      {hasPickup && owner && order.pickup ? (
        <View className="gap-3">
          <Typography.Heading type="h5">Pickup details</Typography.Heading>
          <ListGroup>
            <ListGroup.Item>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle>
                  Singapore{" "}
                  <Typography weight="medium" className="font-mono">
                    {owner.postalCode}
                  </Typography>{" "}
                  · {owner.area}
                </ListGroup.ItemTitle>
                <ListGroup.ItemDescription>
                  {ownerFirstName}'s pickup postal code
                </ListGroup.ItemDescription>
              </ListGroup.ItemContent>
            </ListGroup.Item>
            <ListGroup.Item>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle className="font-mono">
                  {order.pickup.window}
                </ListGroup.ItemTitle>
                <ListGroup.ItemDescription>
                  {ownerFirstName} will be home in this window
                </ListGroup.ItemDescription>
              </ListGroup.ItemContent>
            </ListGroup.Item>
            <ListGroup.Item>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle>
                  Meeting spot: agreed in chat
                </ListGroup.ItemTitle>
                <ListGroup.ItemDescription>
                  {ownerFirstName} shares the exact spot in the chat
                </ListGroup.ItemDescription>
              </ListGroup.ItemContent>
            </ListGroup.Item>
          </ListGroup>

          <Surface variant="secondary" className="items-center gap-1">
            <Typography type="body-sm" color="muted">
              {order.status === "ready"
                ? "Show this code at pickup"
                : "Your collection code for pickup"}
            </Typography>
            <Typography
              type="h1"
              className="font-mono tracking-widest"
              accessibilityLabel={`Collection code ${order.pickup.collectionCode.split("").join(" ")}`}
            >
              {order.pickup.collectionCode}
            </Typography>
            <Typography type="body-sm" color="muted" align="center">
              {order.status === "ready"
                ? `${ownerFirstName} hands over all `
                : `When it's ready, ${ownerFirstName} hands over all `}
              <Typography type="body-sm" color="muted" className="font-mono">
                {pieces}
              </Typography>{" "}
              {plural(pieces, "piece")} together
            </Typography>
          </Surface>

          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
            accessible
            accessibilityRole="button"
            accessibilityLabel={
              order.unread
                ? `Chat with ${ownerFirstName}, ${order.unread} unread`
                : `Chat with ${ownerFirstName}`
            }
          >
            <Button variant="filled" onPress={() => comingSoon("Chat")}>
              <Text
                style={{ width: "100%" }}
                modifiers={
                  Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                }
              >
                {order.unread
                  ? `Chat with ${ownerFirstName} · ${order.unread} new`
                  : `Chat with ${ownerFirstName}`}
              </Text>
            </Button>
          </Host>
          <View className="flex-row gap-3">
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ flex: 1 }}
            >
              <Button variant="outlined" onPress={() => comingSoon("Maps")}>
                <Text
                  style={{ width: "100%" }}
                  modifiers={
                    Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                  }
                >
                  Open in Maps
                </Text>
              </Button>
            </Host>
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ flex: 1 }}
            >
              <Button
                variant="outlined"
                onPress={() => comingSoon("Changing your pickup")}
              >
                <Text
                  style={{ width: "100%" }}
                  modifiers={
                    Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                  }
                >
                  Can't make it
                </Text>
              </Button>
            </Host>
          </View>
        </View>
      ) : null}

      <View className="gap-3">
        <Typography.Heading type="h5">Progress</Typography.Heading>
        <Timeline size="sm" density="compact">
          {order.timeline.map((item, index) => {
            const done = index < step || order.status === "collected";
            const current = index === step && !done;
            return (
              <Timeline.Item
                key={item.label}
                status={done ? "success" : current ? "current" : "muted"}
              >
                <Timeline.Rail />
                <Timeline.Content accessibilityState={{ selected: current }}>
                  <Timeline.Title
                    className={done || current ? undefined : "text-muted"}
                  >
                    {item.label}
                  </Timeline.Title>
                  {item.date ? (
                    <Timeline.Description className="font-mono">
                      {item.date}
                    </Timeline.Description>
                  ) : null}
                </Timeline.Content>
              </Timeline.Item>
            );
          })}
        </Timeline>
      </View>

      <View className="gap-3">
        <View className="flex-row items-baseline justify-between">
          <Typography.Heading type="h5">In this order</Typography.Heading>
          <Typography type="body-sm" color="muted">
            <Typography type="body-sm" color="muted" className="font-mono">
              {models}
            </Typography>{" "}
            {plural(models, "model")} ·{" "}
            <Typography type="body-sm" color="muted" className="font-mono">
              {pieces}
            </Typography>{" "}
            {plural(pieces, "piece")}
          </Typography>
        </View>
        <ListGroup>
          {order.lines.map((line) => (
            <ListGroup.Item
              key={`${line.name}-${line.material}-${line.colour}`}
            >
              <ListGroup.ItemPrefix>
                <ModelTile hex={line.hex} size={40} />
              </ListGroup.ItemPrefix>
              <ListGroup.ItemContent>
                <ListGroup.ItemTitle>{line.name}</ListGroup.ItemTitle>
                <ListGroup.ItemDescription>
                  {line.material} · {line.colour} ·{" "}
                  <Typography
                    type="body-sm"
                    color="muted"
                    className="font-mono"
                  >
                    {line.size}
                  </Typography>
                </ListGroup.ItemDescription>
              </ListGroup.ItemContent>
              <ListGroup.ItemSuffix>
                <Typography
                  className="font-mono"
                  accessibilityLabel={`Quantity ${line.qty}`}
                >
                  ×{line.qty}
                </Typography>
              </ListGroup.ItemSuffix>
            </ListGroup.Item>
          ))}
        </ListGroup>
        <View className="flex-row justify-between px-1">
          <Typography type="body-sm" color="muted">
            Filament and print time
          </Typography>
          <Typography type="body-sm" className="font-mono">
            {order.grams} g · {formatMinutes(order.minutes)}
          </Typography>
        </View>
      </View>

      {owner ? (
        <ListGroup accessibilityLabel="Printer owner">
          <ListGroup.Item>
            <ListGroup.ItemPrefix>
              <Avatar alt={owner.name}>
                <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
              </Avatar>
            </ListGroup.ItemPrefix>
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle>{owner.name}</ListGroup.ItemTitle>
              <ListGroup.ItemDescription>
                {owner.area} · {owner.printer} ·{" "}
                <Typography type="body-sm" color="muted" className="font-mono">
                  {owner.prints}
                </Typography>{" "}
                prints
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
          </ListGroup.Item>
        </ListGroup>
      ) : null}
    </ScrollView>
  );
}
