import { Button, Host, Text } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Avatar,
  Card,
  Chip,
  ListGroup,
  Surface,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { EmptyState, ProgressBar, Timeline } from "heroui-native-pro";
import { Alert, Platform, ScrollView, View } from "react-native";

import { ModelTile } from "@/components/model-tile";
import { StatusChip } from "@/components/status-chip";
import { formatMinutes, MAX_OWNERS_AGAIN, owners } from "@/data/mock";
import { useOrders } from "@/data/store";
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
  const mutedColor = useThemeColor("muted");
  const router = useRouter();
  const { orders, cancel, reorder } = useOrders();
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="p-4"
      >
        <Stack.Screen options={{ title: "Order" }} />
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <SymbolView name="shippingbox" size={24} tintColor={mutedColor} />
            </EmptyState.Media>
            <EmptyState.Title>Order not found</EmptyState.Title>
            <EmptyState.Description>
              This order was cancelled or is no longer available.
            </EmptyState.Description>
          </EmptyState.Header>
        </EmptyState>
      </ScrollView>
    );
  }

  const comingSoon = (label: string) =>
    toast.show({ label: `${label} is coming soon` });

  const confirmCancel = () =>
    Alert.alert(
      "Cancel this order?",
      "Owners you asked won't see it any more.",
      [
        { text: "Keep order", style: "cancel" },
        {
          text: "Cancel order",
          style: "destructive",
          onPress: () => {
            cancel(order.id);
            router.back();
            toast.show({ label: "Order cancelled" });
          },
        },
      ],
    );

  const chooseOwnersAgain = () =>
    router.push({
      pathname: "/orders/choose-owners",
      params: { orderId: order.id },
    });

  const openChat = () =>
    router.push({
      pathname: "/orders/chat/[orderId]",
      params: { orderId: order.id },
    });

  const addToCartAgain = () => {
    reorder(order.id);
    toast.show({ label: "Added to your cart" });
    router.push("/cart");
  };

  const models = order.lines.length;
  const pieces = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const materials = [...new Set(order.lines.map((line) => line.material))].join(
    " and ",
  );
  // Timelines after an expiry or release have two extra steps before "Accepted".
  const step =
    currentStep[order.status] + Math.max(0, order.timeline.length - 5);
  const owner = order.owner;
  const ownerFirstName = owner?.name.replace(/\s+\S\.$/, "");
  const hasPickup =
    owner &&
    order.pickup &&
    ["accepted", "printing", "ready"].includes(order.status);
  const hoursLeft = Number.parseInt(order.expiresIn ?? "0", 10);
  const round = order.round ?? 1;
  const askedNames = (order.askedBefore ?? []).map(
    (id) => owners.find((o) => o.id === id)?.name.replace(/\s+\S\.$/, "") ?? id,
  );
  const askedList =
    askedNames.length > 1
      ? `${askedNames.slice(0, -1).join(", ")} and ${askedNames.at(-1)}`
      : askedNames.join("");
  const collected = order.status === "collected";
  const maxOwners = order.maxOwners ?? MAX_OWNERS_AGAIN;
  const allModels =
    models === 2 ? (
      "both"
    ) : (
      <>
        all{" "}
        <Typography color="muted" className="font-mono">
          {models}
        </Typography>
      </>
    );
  const chatDeleted = order.chat?.state === "deleted";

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
                {round > 1 ? "new " : ""}
                {plural(order.candidates.length, "owner")}
              </Card.Title>
              <Card.Description>
                Sent {order.sentAt}
                {round > 1
                  ? order.releasedBy
                    ? `, after ${order.releasedBy} released it`
                    : ", after no one accepted your first request"
                  : ""}
                . {order.candidates.length === 1 ? "They" : "Each of them"} can
                print {allModels} {plural(models, "model")}.
                {order.candidates.length === 1
                  ? ""
                  : " The first to accept prints the whole order."}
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
                {maxOwners}
              </Typography>{" "}
              other owners.
            </Typography.Paragraph>

            <Host
              matchContents={{ vertical: true }}
              seedColor={danger}
              style={{ width: "100%" }}
            >
              <Button variant="outlined" onPress={confirmCancel}>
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

      {order.status === "expired" ? (
        <Card>
          <Card.Body className="gap-4">
            <View className="gap-1">
              <Card.Title>
                No one accepted in{" "}
                <Typography weight="medium" className="font-mono text-lg">
                  24 h
                </Typography>
              </Card.Title>
              <Card.Description>
                Your request to {askedList} ended on{" "}
                <Typography color="muted" className="font-mono">
                  {order.expiredAt}
                </Typography>
                . Your cart of{" "}
                <Typography color="muted" className="font-mono">
                  {models}
                </Typography>{" "}
                {plural(models, "model")} and their options are saved. Choose
                owners again to send it out.
              </Card.Description>
            </View>
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ width: "100%" }}
            >
              <Button variant="filled" onPress={chooseOwnersAgain}>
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
            <Host
              matchContents={{ vertical: true }}
              seedColor={danger}
              style={{ width: "100%" }}
            >
              <Button variant="outlined" onPress={confirmCancel}>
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
        <Card>
          <Card.Body className="gap-4">
            <View className="gap-1">
              <Card.Title>{order.releasedBy} released your order</Card.Title>
              <Card.Description>
                {order.releasedBy} couldn't finish it and released the whole
                order on{" "}
                <Typography color="muted" className="font-mono">
                  {order.releasedAt}
                </Typography>
                . Your files and options haven't changed. Choose up to{" "}
                <Typography color="muted" className="font-mono">
                  {maxOwners}
                </Typography>{" "}
                new owners who can print {allModels} {plural(models, "model")}.
              </Card.Description>
            </View>
            {order.releaseReason ? (
              <Surface variant="secondary" className="gap-1">
                <Typography type="body-sm" color="muted">
                  {order.releasedBy}'s reason
                </Typography>
                <Typography>"{order.releaseReason}"</Typography>
              </Surface>
            ) : null}
            <Typography.Paragraph type="body-sm" color="muted">
              {order.releasedBy} won't be in your list for this order.
            </Typography.Paragraph>
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ width: "100%" }}
            >
              <Button variant="filled" onPress={chooseOwnersAgain}>
                <Text
                  style={{ width: "100%" }}
                  modifiers={
                    Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                  }
                >
                  Choose new owners
                </Text>
              </Button>
            </Host>
            <Host
              matchContents={{ vertical: true }}
              seedColor={danger}
              style={{ width: "100%" }}
            >
              <Button variant="outlined" onPress={confirmCancel}>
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

      {collected && owner ? (
        <Card>
          <Card.Body className="gap-4">
            <Typography.Paragraph>
              You picked up{" "}
              {models === 2 ? (
                "both"
              ) : (
                <>
                  all <Typography className="font-mono">{models}</Typography>
                </>
              )}{" "}
              {plural(models, "model")} (
              <Typography className="font-mono">{pieces}</Typography>{" "}
              {plural(pieces, "piece")}) from {ownerFirstName} on{" "}
              <Typography className="font-mono">{order.collectedAt}</Typography>
              .
            </Typography.Paragraph>
            <Typography.Paragraph type="body-sm" color="muted">
              {ownerFirstName}'s postal code is hidden again.{" "}
              {chatDeleted
                ? `Your chat was deleted on ${order.chat?.deletedOn}.`
                : `Your chat and its photos are deleted on ${order.chat?.deletesOn}.`}
            </Typography.Paragraph>
            {order.chat && !chatDeleted ? (
              <Host
                matchContents={{ vertical: true }}
                seedColor={accent}
                style={{ width: "100%" }}
              >
                <Button variant="outlined" onPress={openChat}>
                  <Text
                    style={{ width: "100%" }}
                    modifiers={
                      Platform.OS === "ios"
                        ? [frame({ maxWidth: Infinity })]
                        : []
                    }
                  >
                    Open chat
                  </Text>
                </Button>
              </Host>
            ) : null}
          </Card.Body>
        </Card>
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
            <Button variant="filled" onPress={openChat}>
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

      {collected ? null : (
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
      )}

      <View className="gap-3">
        <View className="flex-row items-baseline justify-between">
          <Typography.Heading type="h5">
            {collected ? "What you collected" : "In this order"}
          </Typography.Heading>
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

      {collected && owner ? (
        <View className="gap-3">
          <Typography type="body-sm" color="muted">
            Printed by {owner.name}, {owner.area}
          </Typography>
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
          >
            <Button variant="filled" onPress={addToCartAgain}>
              <Text
                style={{ width: "100%" }}
                modifiers={
                  Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                }
              >
                Add these to cart again
              </Text>
            </Button>
          </Host>
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
          >
            <Button variant="outlined" onPress={() => router.push("/saved")}>
              <Text
                style={{ width: "100%" }}
                modifiers={
                  Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                }
              >
                Go to Saved
              </Text>
            </Button>
          </Host>
          <View className="items-center">
            <Typography type="body-sm" color="muted" align="center">
              Something wrong with one of the prints?
            </Typography>
            <Host matchContents seedColor={accent}>
              <Button
                variant="text"
                label="Report a problem"
                onPress={() => comingSoon("Reporting a problem")}
              />
            </Host>
          </View>
        </View>
      ) : owner ? (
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
