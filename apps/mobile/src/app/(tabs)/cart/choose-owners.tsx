import { Button, Collapsible, Host, RNHostView, Text } from "@expo/ui";
import { contentShape, frame, shapes } from "@expo/ui/swift-ui/modifiers";
import { ModelTile } from "@mobile/components/model-tile";
import {
  colours,
  customer,
  MAX_OWNERS_FIRST_ROUND,
  models,
} from "@mobile/data/mock";
import { toOwner } from "@mobile/data/orders";
import { useCart, useOrders, useProfile } from "@mobile/data/store";
import type { Material } from "@mobile/data/types";
import {
  requestNotifications,
  useNotificationStatus,
} from "@mobile/lib/notifications";
import { useTRPC } from "@mobile/lib/trpc";
import { useQuery } from "@tanstack/react-query";
import { AppleMaps } from "expo-maps";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Avatar,
  Card,
  colorKit,
  Separator,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState, useTransition } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** "118 × 64 × 40 mm" -> [118, 64, 40] */
const sizeMm = (size: string) => {
  const [w = 1, d = 1, h = 1] = size.match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  return [w, d, h] as [number, number, number];
};

const materialId = (material: Material) =>
  material.toLowerCase() as "pla" | "petg" | "tpu";

/** "Jun Hao T." -> "Jun Hao": first names only in copy. */
const firstName = (name: string) => name.replace(/ \S+\.$/, "");

const joinNames = (names: string[]) =>
  names.join(", ").replace(/, ([^,]*)$/, " and $1");

export default function ChooseOwnersScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { lines, clear } = useCart();
  const {
    orders,
    isPending: ordersPending,
    send,
    resend,
    cancel,
  } = useOrders();
  const trpc = useTRPC();
  const { profile } = useProfile();
  const [notificationStatus, setNotificationStatus] = useNotificationStatus();
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const [accent, accentForeground, muted, danger, link, foreground] =
    useThemeColor([
      "accent",
      "accent-foreground",
      "muted",
      "danger",
      "link",
      "default-foreground",
    ]);
  const order = orderId ? orders.find((o) => o.id === orderId) : undefined;
  // The cart as the API takes it: one line per model.
  const requestLines = lines.flatMap((line) => {
    const model = models.find((m) => m.id === line.modelId);
    return model
      ? [
          {
            name: model.name,
            material: materialId(line.material),
            colourId: line.colourId,
            quantity: line.qty,
            sizeMm: sizeMm(model.size),
            gramsEach: model.grams,
            minutesEach: model.minutes,
            fileCount: model.parts,
            note: line.note,
          },
        ]
      : [];
  });
  /** Gives the small text buttons a 44pt tap target. */
  const tapTarget =
    Platform.OS === "ios"
      ? [frame({ minHeight: 44 }), contentShape(shapes.rectangle())]
      : [];
  const [chosen, setChosen] = useState<string[]>([]);
  const [isIneligibleOpen, setIsIneligibleOpen] = useState(false);
  /** Snapshot shown after sending, so it survives the cart being cleared. */
  const [sent, setSent] = useState<{
    names: string[];
    code?: string;
    tiles: { image?: string; hex: string }[];
  }>();

  const makers = useQuery({
    ...trpc.makers.nearby.queryOptions(
      order ? { orderId: order.id } : { lines: requestLines },
    ),
    enabled: !sent && (order ? true : !orderId && requestLines.length > 0),
  });

  if (sent) {
    const goToOrder = () => {
      if (order) {
        router.dismissTo({
          pathname: "/orders/[orderId]",
          params: { orderId: order.id },
        });
        return;
      }
      router.dismissAll();
      router.navigate(
        sent.code
          ? { pathname: "/orders/[orderId]", params: { orderId: sent.code } }
          : "/orders",
      );
    };
    const goToOrders = () => {
      if (order) {
        router.dismissTo("/orders");
        return;
      }
      router.dismissAll();
      router.navigate("/orders");
    };
    const turnOnNotifications = () =>
      startTransition(async () => {
        try {
          const status = await requestNotifications();
          setNotificationStatus(status);
          if (status === "granted") toast.show({ label: "Notifications on" });
        } catch {
          // The order is sent either way; notifications can wait.
        }
        goToOrder();
      });
    const canAsk = notificationStatus === "undetermined";
    const isDenied = notificationStatus === "denied";

    return (
      <View
        className="flex-1 bg-background"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 12 }}
      >
        <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
        <View
          accessible={false}
          className="h-64 flex-row items-center justify-center"
        >
          {sent.tiles.map((tile, index) => (
            <View
              key={`${tile.image ?? tile.hex}-${index}`}
              style={{
                marginLeft: index > 0 ? -12 : 0,
                marginTop: index > 0 ? 24 : 0,
                transform: [{ rotate: index > 0 ? "7deg" : "-8deg" }],
              }}
            >
              <ModelTile image={tile.image} hex={tile.hex} size={140} />
            </View>
          ))}
          <View className="absolute bottom-6 size-14 items-center justify-center rounded-full border-4 border-background bg-accent">
            <SymbolView
              name="checkmark"
              size={22}
              weight="bold"
              tintColor={accentForeground}
            />
          </View>
        </View>

        <View className="flex-1 items-center gap-2 px-6 pt-4">
          <Typography.Heading
            type="h2"
            align="center"
            accessibilityRole="header"
          >
            Request sent
          </Typography.Heading>
          <Typography color="muted" align="center">
            {joinNames(sent.names)} {sent.names.length === 1 ? "has" : "have"}{" "}
            24 hours to accept. The first one who does prints your order.
          </Typography>
          {sent.code ? (
            <Typography type="body-sm" color="muted" className="mt-1">
              Order{" "}
              <Typography
                type="body-sm"
                weight="semibold"
                className="font-mono"
              >
                {sent.code}
              </Typography>
            </Typography>
          ) : null}

          {canAsk || isDenied ? (
            <Card accessibilityLabel="Notifications" className="mt-5 w-full">
              <Card.Body className="flex-row items-start gap-3">
                <View
                  accessible={false}
                  className="size-10 items-center justify-center rounded-xl bg-default"
                >
                  <SymbolView name="bell" size={20} tintColor={foreground} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Typography weight="semibold">
                    Know when a maker accepts
                  </Typography>
                  {isDenied ? (
                    <>
                      <Typography type="body-sm" color="muted">
                        Turn on notifications in Settings to hear when a maker
                        accepts.
                      </Typography>
                      <Host
                        matchContents
                        seedColor={link}
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel="Open Settings"
                      >
                        <Button
                          variant="text"
                          onPress={() => Linking.openSettings()}
                        >
                          <Text
                            textStyle={{ color: link }}
                            modifiers={tapTarget}
                          >
                            Open Settings
                          </Text>
                        </Button>
                      </Host>
                    </>
                  ) : (
                    <Typography type="body-sm" color="muted">
                      We’ll only notify you about this order: accepted, ready to
                      collect and new messages.
                    </Typography>
                  )}
                </View>
              </Card.Body>
            </Card>
          ) : null}
        </View>

        <View className="gap-1 px-4 pt-3">
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
          >
            <Button
              variant="filled"
              disabled={isPending}
              onPress={canAsk ? turnOnNotifications : goToOrder}
            >
              <Text
                style={{ width: "100%" }}
                modifiers={
                  Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                }
              >
                {canAsk ? "Turn on notifications" : "View order"}
              </Text>
            </Button>
          </Host>
          <Host
            matchContents={{ vertical: true }}
            seedColor={link}
            style={{ width: "100%", minHeight: 44 }}
            accessible
            accessibilityRole="button"
            accessibilityLabel={
              canAsk ? "Not now, go to Orders" : "Go to Orders"
            }
          >
            <Button variant="text" onPress={goToOrders}>
              <Text
                textStyle={{ color: link }}
                style={{ width: "100%" }}
                modifiers={
                  Platform.OS === "ios"
                    ? [
                        frame({ maxWidth: Infinity, minHeight: 44 }),
                        contentShape(shapes.rectangle()),
                      ]
                    : []
                }
              >
                {canAsk ? "Not now, go to Orders" : "Go to Orders"}
              </Text>
            </Button>
          </Host>
        </View>
      </View>
    );
  }

  if (orderId && !order && ordersPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-4">
        <ActivityIndicator accessibilityLabel="Loading your order" />
      </View>
    );
  }

  if (orderId && !order) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-4">
        <Typography color="muted">
          This order is no longer available.
        </Typography>
      </View>
    );
  }

  if (makers.isLoading || makers.error) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background p-4">
        {makers.error ? (
          <Typography color="muted" align="center">
            Couldn’t load makers near you. {makers.error.message}
          </Typography>
        ) : (
          <ActivityIndicator accessibilityLabel="Finding makers near you" />
        )}
      </View>
    );
  }

  const max = order?.maxOwners ?? MAX_OWNERS_FIRST_ROUND;

  const items = order
    ? order.lines.map((line) => ({
        key: line.name,
        hex: line.hex,
        image: line.image,
        size: line.size,
        combo: `${line.material} ${line.colour}`,
        qty: line.qty,
      }))
    : lines.flatMap((line) => {
        const model = models.find((m) => m.id === line.modelId);
        const colour = colours.find((c) => c.id === line.colourId);
        return model && colour
          ? [
              {
                key: line.modelId,
                hex: colour.hex,
                image: model.image,
                size: model.size,
                combo: `${line.material} ${colour.name}`,
                qty: line.qty,
              },
            ]
          : [];
      });
  const pieces = items.reduce((sum, item) => sum + item.qty, 0);
  const combos = [...new Set(items.map((item) => item.combo))];
  const largest = Math.max(
    0,
    ...items.map((item) => Number.parseInt(item.size, 10) || 0),
  );

  // The API leaves out makers asked before or who released this order.
  const eligibleOwners = (makers.data?.eligible ?? []).map(toOwner);
  const ineligible = (makers.data?.ineligible ?? []).map(
    ({ maker, reason }) => ({ owner: toOwner(maker), reason }),
  );
  // Choosing again lists them inline; a new cart folds them away.
  const lockedOwners = order ? ineligible : [];
  const hiddenCount = order?.askedBefore?.length ?? 0;
  const ineligibleOwners = order ? [] : ineligible;
  const askedNames = joinNames(
    (order?.askedBefore ?? []).map((asked) => firstName(asked.name)),
  );

  const count = chosen.length;
  const isFull = count >= max;

  const toggle = (ownerId: string) =>
    setChosen((current) =>
      current.includes(ownerId)
        ? current.filter((id) => id !== ownerId)
        : current.length < max && eligibleOwners.some((o) => o.id === ownerId)
          ? [...current, ownerId]
          : current,
    );

  const sendRequest = () =>
    startTransition(async () => {
      const names = chosen.flatMap((id) => {
        const owner = eligibleOwners.find((o) => o.id === id);
        return owner ? [firstName(owner.name)] : [];
      });
      const tiles = items.slice(0, 2).map(({ image, hex }) => ({ image, hex }));
      try {
        if (order) {
          await resend(order.id, chosen);
          setSent({ names, code: order.code, tiles });
          return;
        }
        const code = await send(requestLines, chosen);
        setSent({ names, code, tiles });
        clear();
      } catch (error) {
        toast.show({ label: (error as Error).message });
      }
    });

  const confirmCancel = (orderId: string) =>
    Alert.alert(
      "Cancel this order?",
      "Makers you asked won't see it any more.",
      [
        { text: "Keep order", style: "cancel" },
        {
          text: "Cancel order",
          style: "destructive",
          onPress: () =>
            cancel(orderId)
              .then(() => {
                router.dismissTo("/orders");
                toast.show({ label: "Order cancelled" });
              })
              .catch((error: Error) => toast.show({ label: error.message })),
        },
      ],
    );

  const allModels = items.length === 2 ? "both" : <>all {items.length}</>;

  const tpuLine = order?.lines.find((line) => line.material === "TPU");
  const hasMap = Platform.OS === "ios";

  const postalCode = (
    <View className="flex-row flex-wrap items-center">
      <Typography
        type="body-sm"
        color="muted"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        Nearest first, from {profile?.postalCode ?? customer.postalCode} ·{" "}
        {profile?.area ?? customer.area} ·{" "}
      </Typography>
      <Host
        matchContents
        seedColor={link}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Change postal code"
      >
        <Button variant="text" onPress={() => router.push("/postal-code")}>
          <Text textStyle={{ color: link }} modifiers={tapTarget}>
            Change
          </Text>
        </Button>
      </Host>
    </View>
  );

  const map = hasMap ? (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Map of makers near you. Circles show each maker's area, not their home. Choose makers from the list below."
      className="h-72 border-b border-border"
    >
      <AppleMaps.View
        style={{ flex: 1 }}
        cameraPosition={{
          coordinates: { latitude: 1.349, longitude: 103.943 },
          zoom: 12.6,
        }}
        uiSettings={{
          compassEnabled: false,
          myLocationButtonEnabled: false,
          scaleBarEnabled: false,
          togglePitchEnabled: false,
        }}
        properties={{
          pointsOfInterest: { including: [] },
          selectionEnabled: false,
        }}
        circles={eligibleOwners.flatMap((owner) => {
          if (!owner.areaCenter) return [];
          const isSelected = chosen.includes(owner.id);
          const tone = isSelected ? accent : muted;
          return [
            {
              id: owner.id,
              center: owner.areaCenter,
              radius: 550,
              color: colorKit.setAlpha(tone, isSelected ? 0.16 : 0.06).hex(),
              lineColor: colorKit.setAlpha(tone, isSelected ? 0.6 : 0.35).hex(),
              lineWidth: isSelected ? 2 : 1,
            },
          ];
        })}
        markers={[
          {
            id: "you",
            coordinates: customer.location,
            systemImage: "person.fill",
            title: "You",
            tintColor: foreground,
          },
          ...eligibleOwners.flatMap((owner) =>
            owner.areaCenter
              ? [
                  {
                    id: owner.id,
                    coordinates: owner.areaCenter,
                    monogram: owner.initials,
                    title: `${firstName(owner.name)}, ${owner.area}`,
                    tintColor: chosen.includes(owner.id) ? accent : muted,
                  },
                ]
              : [],
          ),
        ]}
        onMarkerClick={(marker) => {
          if (marker.id && marker.id !== "you") toggle(marker.id);
        }}
        onCircleClick={(circle) => {
          if (circle.id) toggle(circle.id);
        }}
      />
    </View>
  ) : null;

  return (
    <View className="flex-1 bg-background">
      {map}
      <ScrollView
        contentInsetAdjustmentBehavior={hasMap ? "never" : "automatic"}
        className="bg-background"
        contentContainerClassName="p-4 gap-4"
      >
        {order ? (
          <View className="gap-1">
            <Stack.Screen
              options={{
                title: order.code,
                headerTitleStyle: { fontFamily: "GeistMono_400Regular" },
              }}
            />
            <Typography type="body-sm" color="muted">
              {order.status === "released" ? "Released" : "Expired"} · round{" "}
              {(order.round ?? 1) + 1}
            </Typography>
            <Typography.Heading type="h4">Choose new makers</Typography.Heading>
            <Typography.Paragraph color="muted">
              {order.title}
            </Typography.Paragraph>
          </View>
        ) : (
          <Typography.Paragraph color="muted">
            Pick up to {MAX_OWNERS_FIRST_ROUND}. The first to accept prints your
            order.
            {hasMap ? " Circles show each maker's area, never their home." : ""}
          </Typography.Paragraph>
        )}

        {order ? (
          <Card accessibilityLabel="Order summary">
            <Card.Body className="gap-3">
              <View className="flex-row items-center gap-3">
                <View className="flex-row">
                  {items.slice(0, 3).map((item, index) => (
                    <View
                      key={item.key}
                      className={index > 0 ? "-ml-4" : undefined}
                    >
                      <ModelTile image={item.image} hex={item.hex} size={40} />
                    </View>
                  ))}
                </View>
                <View className="flex-1">
                  <Typography weight="medium">
                    {items.length} models · {pieces} pieces
                  </Typography>
                  <Typography type="body-xs" color="muted">
                    {combos.join(", ")} · largest {largest} mm
                  </Typography>
                </View>
              </View>
              <Separator />
              {order.status === "released" ? (
                <Typography type="body-sm">
                  {order.releasedBy} released this order on{" "}
                  {order.releasedAt?.split(",")[0]}, so they aren’t listed. Your
                  files and options are unchanged.
                </Typography>
              ) : (
                <View className="gap-1">
                  <Typography weight="medium">
                    No one accepted in 24 h
                  </Typography>
                  <Typography type="body-sm">
                    Your request to {askedNames} ended on {order.expiredAt}.
                    Your cart of {items.length} models and their options are
                    saved. Choose makers again to send it out.
                  </Typography>
                </View>
              )}
            </Card.Body>
          </Card>
        ) : null}

        <View className="gap-3">
          {order ? (
            <View className="gap-1">
              <Typography.Heading type="h5">
                Choose up to {max} makers
              </Typography.Heading>
              {postalCode}
              {hiddenCount > 0 ? (
                <View className="flex-row items-center gap-1">
                  <SymbolView
                    name="eye.slash"
                    size={14}
                    tintColor={muted}
                    accessible={false}
                  />
                  <Typography type="body-sm" color="muted">
                    {hiddenCount} {hiddenCount === 1 ? "maker" : "makers"} you
                    asked before {hiddenCount === 1 ? "is" : "are"} hidden
                  </Typography>
                </View>
              ) : null}
            </View>
          ) : null}

          <Card
            accessibilityLabel={`Makers who can print all ${pieces} items, nearest first`}
          >
            <Card.Body>
              {eligibleOwners.map((owner, index) => {
                const isSelected = chosen.includes(owner.id);
                const isDisabled = !isSelected && isFull;
                return (
                  <View key={owner.id}>
                    {index > 0 ? <Separator /> : null}
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel={`${owner.name}, ${owner.area}, ${owner.distance}, ${owner.printer}`}
                      accessibilityHint={
                        isDisabled
                          ? `You can pick up to ${max}. Untick one to swap.`
                          : undefined
                      }
                      accessibilityState={{
                        checked: isSelected,
                        disabled: isDisabled,
                      }}
                      disabled={isDisabled}
                      onPress={() => toggle(owner.id)}
                      className={`min-h-11 flex-row items-center gap-3 py-3 ${isDisabled ? "opacity-50" : ""}`}
                    >
                      <Avatar size="md" alt={owner.name}>
                        <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
                      </Avatar>
                      <View className="flex-1">
                        <Typography weight="semibold">{owner.name}</Typography>
                        <Typography type="body-sm" color="muted">
                          {owner.area} · {owner.distance} · {owner.printer}
                        </Typography>
                      </View>
                      <SymbolView
                        name={isSelected ? "checkmark.circle.fill" : "circle"}
                        size={28}
                        tintColor={isSelected ? accent : muted}
                        accessible={false}
                      />
                    </Pressable>
                  </View>
                );
              })}

              {lockedOwners.map(({ owner, reason }, index) => (
                <View key={owner.id}>
                  {eligibleOwners.length > 0 || index > 0 ? (
                    <Separator />
                  ) : null}
                  <View
                    accessible
                    accessibilityRole="checkbox"
                    accessibilityLabel={`${owner.name}, ${reason}`}
                    accessibilityState={{ checked: false, disabled: true }}
                    className="min-h-11 flex-row items-center gap-3 py-3 opacity-50"
                  >
                    <Avatar size="md" alt={owner.name}>
                      <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
                    </Avatar>
                    <View className="flex-1">
                      <Typography weight="semibold">{owner.name}</Typography>
                      <Typography type="body-sm" color="muted">
                        {owner.area} · {owner.distance} · {owner.printer}
                      </Typography>
                      <Typography type="body-sm" color="muted">
                        Can’t pick: {reason}
                      </Typography>
                    </View>
                  </View>
                </View>
              ))}
            </Card.Body>
          </Card>

          {order ? (
            <>
              <Typography type="body-xs" color="muted">
                Only makers who can print {allModels} models
                {tpuLine
                  ? `, including the TPU ${tpuLine.name.split(" ").at(-1)?.toLowerCase()},`
                  : ""}{" "}
                can be chosen.
              </Typography>
              <Host
                matchContents={{ vertical: true }}
                seedColor={danger}
                style={{ width: "100%" }}
              >
                <Button
                  variant="outlined"
                  onPress={() => confirmCancel(order.id)}
                >
                  <Text
                    style={{ width: "100%" }}
                    modifiers={
                      Platform.OS === "ios"
                        ? [frame({ maxWidth: Infinity })]
                        : []
                    }
                  >
                    Cancel order
                  </Text>
                </Button>
              </Host>
            </>
          ) : ineligibleOwners.length > 0 ? (
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ width: "100%" }}
            >
              <Collapsible
                isOpen={isIneligibleOpen}
                onOpenChange={setIsIneligibleOpen}
                label={`${ineligibleOwners.length} more nearby can't print everything`}
                labelStyle={{ color: muted }}
              >
                <RNHostView matchContents={{ vertical: true }}>
                  <View className="gap-3 py-2">
                    {ineligibleOwners.map(({ owner: other, reason }) => (
                      <View
                        key={other.name}
                        className="flex-row items-center gap-3"
                      >
                        <Avatar size="sm" alt={other.name}>
                          <Avatar.Fallback>{other.initials}</Avatar.Fallback>
                        </Avatar>
                        <View className="flex-1">
                          <Typography type="body-sm" weight="medium">
                            {other.name}
                          </Typography>
                          <Typography type="body-xs" color="muted">
                            {other.area} · {other.distance} · {reason}
                          </Typography>
                        </View>
                      </View>
                    ))}
                  </View>
                </RNHostView>
              </Collapsible>
            </Host>
          ) : null}
        </View>
      </ScrollView>

      <View
        className="border-t border-border bg-background px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="filled"
            disabled={count === 0 || isPending}
            onPress={sendRequest}
          >
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              {count === 0
                ? "Pick at least 1 maker"
                : `Send request to ${count} ${count === 1 ? "maker" : "makers"}${count === max ? " (max)" : ""}`}
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
