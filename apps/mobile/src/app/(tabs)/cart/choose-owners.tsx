import {
  Button,
  Checkbox,
  Collapsible,
  Host,
  RNHostView,
  Text,
} from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Avatar,
  Card,
  Separator,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ModelTile } from "@/components/model-tile";
import {
  cartOwners,
  colours,
  customer,
  ineligibleOwners,
  MAX_OWNERS_FIRST_ROUND,
  models,
  owners,
} from "@/data/mock";
import { useCart, useOrders } from "@/data/store";

export default function ChooseOwnersScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { lines, clear } = useCart();
  const { orders, resend, cancel } = useOrders();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const [accent, muted, danger] = useThemeColor(["accent", "muted", "danger"]);
  const order = orderId ? orders.find((o) => o.id === orderId) : undefined;
  const [chosen, setChosen] = useState(orderId ? [] : ["junhao", "siti"]);
  const [isIneligibleOpen, setIsIneligibleOpen] = useState(false);

  if (orderId && !order) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-4">
        <Typography color="muted">
          This order is no longer available.
        </Typography>
      </View>
    );
  }

  const max = order?.maxOwners ?? MAX_OWNERS_FIRST_ROUND;

  const items = order
    ? order.lines.map((line) => ({
        key: line.name,
        hex: line.hex,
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

  const releaserId = order?.releasedBy
    ? owners.find((o) => o.name.startsWith(`${order.releasedBy} `))?.id
    : undefined;
  const hidden = new Set([
    ...(order?.askedBefore ?? []),
    ...(releaserId ? [releaserId] : []),
  ]);
  const ineligible = order?.ineligible ?? [];
  const eligibleOwners = order
    ? owners.filter(
        (o) => !hidden.has(o.id) && !ineligible.some((i) => i.ownerId === o.id),
      )
    : cartOwners;
  const lockedOwners = ineligible.flatMap(({ ownerId, reason }) => {
    const owner = owners.find((o) => o.id === ownerId);
    return owner && !hidden.has(owner.id) ? [{ owner, reason }] : [];
  });
  const askedNames = (order?.askedBefore ?? [])
    .flatMap((id) => {
      const owner = owners.find((o) => o.id === id);
      return owner ? [owner.name.replace(/ \S+\.$/, "")] : [];
    })
    .join(", ")
    .replace(/, ([^,]*)$/, " and $1");

  const count = chosen.length;
  const isFull = count >= max;

  const toggle = (ownerId: string, isSelected: boolean) =>
    setChosen((current) =>
      isSelected
        ? current.length < max && !current.includes(ownerId)
          ? [...current, ownerId]
          : current
        : current.filter((id) => id !== ownerId),
    );

  const sendRequest = () => {
    if (order) {
      resend(order.id, chosen);
      toast.show({ label: "Request sent" });
      router.dismissTo({
        pathname: "/orders/[orderId]",
        params: { orderId: order.id },
      });
      return;
    }
    clear();
    router.dismissAll();
    router.navigate(
      orders.some((o) => o.id === "mg-1052")
        ? { pathname: "/orders/[orderId]", params: { orderId: "mg-1052" } }
        : "/orders",
    );
  };

  const confirmCancel = (orderId: string) =>
    Alert.alert(
      "Cancel this order?",
      "Owners you asked won't see it any more.",
      [
        { text: "Keep order", style: "cancel" },
        {
          text: "Cancel order",
          style: "destructive",
          onPress: () => {
            cancel(orderId);
            router.dismissTo("/orders");
            toast.show({ label: "Order cancelled" });
          },
        },
      ],
    );

  const allModels =
    items.length === 2 ? (
      "both"
    ) : (
      <>
        all{" "}
        <Typography type="body-xs" color="muted" className="font-mono">
          {items.length}
        </Typography>
      </>
    );

  const tpuLine = order?.lines.find((line) => line.material === "TPU");

  const postalCode = (
    <View className="flex-row flex-wrap items-center">
      <Typography type="body-sm" color="muted">
        Nearest first, from{" "}
        <Typography type="body-sm" className="font-mono">
          {customer.postalCode}
        </Typography>{" "}
        · {customer.area} ·{" "}
      </Typography>
      <Host
        matchContents
        seedColor={accent}
        accessibilityLabel="Change postal code"
      >
        <Button
          variant="text"
          label="Change"
          onPress={() =>
            toast.show({
              label: "Changing your postal code is coming soon",
            })
          }
        />
      </Host>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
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
              <Typography type="body-sm" color="muted" className="font-mono">
                {(order.round ?? 1) + 1}
              </Typography>
            </Typography>
            <Typography.Heading type="h4">Choose new owners</Typography.Heading>
            <Typography.Paragraph color="muted">
              {order.title}
            </Typography.Paragraph>
          </View>
        ) : (
          <View className="gap-1">
            <Typography type="body-sm" color="muted">
              Checkout · step{" "}
              <Typography type="body-sm" color="muted" className="font-mono">
                2
              </Typography>{" "}
              of{" "}
              <Typography type="body-sm" color="muted" className="font-mono">
                2
              </Typography>
            </Typography>
            <Typography.Paragraph color="muted">
              Tick up to{" "}
              <Typography color="muted" className="font-mono">
                {MAX_OWNERS_FIRST_ROUND}
              </Typography>{" "}
              owners nearby. Your request goes to all of them at once.
            </Typography.Paragraph>
          </View>
        )}

        <Card accessibilityLabel={order ? "Order summary" : "Cart summary"}>
          <Card.Body className="gap-3">
            <View className="flex-row items-center gap-3">
              <View className="flex-row">
                {items.slice(0, 3).map((item, index) => (
                  <View
                    key={item.key}
                    className={index > 0 ? "-ml-4" : undefined}
                  >
                    <ModelTile hex={item.hex} size={40} />
                  </View>
                ))}
              </View>
              <View className="flex-1">
                <Typography weight="medium">
                  <Typography weight="medium" className="font-mono">
                    {items.length}
                  </Typography>{" "}
                  models ·{" "}
                  <Typography weight="medium" className="font-mono">
                    {pieces}
                  </Typography>{" "}
                  pieces
                </Typography>
                <Typography type="body-xs" color="muted">
                  {combos.join(", ")} · largest{" "}
                  <Typography
                    type="body-xs"
                    color="muted"
                    className="font-mono"
                  >
                    {largest} mm
                  </Typography>
                </Typography>
              </View>
              {order ? null : (
                <Host
                  matchContents
                  seedColor={accent}
                  accessibilityLabel="Edit cart"
                >
                  <Button
                    variant="text"
                    label="Edit"
                    onPress={() => router.back()}
                  />
                </Host>
              )}
            </View>
            <Separator />
            {order?.status === "released" ? (
              <Typography type="body-sm">
                {order.releasedBy} released this order on{" "}
                <Typography type="body-sm" className="font-mono">
                  {order.releasedAt?.split(",")[0]}
                </Typography>
                , so he isn't listed. Your files and options are unchanged.
              </Typography>
            ) : order ? (
              <View className="gap-1">
                <Typography weight="medium">No one accepted in 24 h</Typography>
                <Typography type="body-sm">
                  Your request to {askedNames} ended on{" "}
                  <Typography type="body-sm" className="font-mono">
                    {order.expiredAt}
                  </Typography>
                  . Your cart of{" "}
                  <Typography type="body-sm" className="font-mono">
                    {items.length}
                  </Typography>{" "}
                  models and their options are saved. Choose owners again to
                  send it out.
                </Typography>
              </View>
            ) : (
              postalCode
            )}
          </Card.Body>
        </Card>

        <View className="gap-3">
          {order ? (
            <View className="gap-1">
              <Typography.Heading type="h5">
                Choose up to{" "}
                <Typography.Heading type="h5" className="font-mono">
                  {max}
                </Typography.Heading>{" "}
                owners
              </Typography.Heading>
              {postalCode}
              {hidden.size > 0 ? (
                <View className="flex-row items-center gap-1">
                  <SymbolView name="eye.slash" size={14} tintColor={muted} />
                  <Typography type="body-sm" color="muted">
                    <Typography
                      type="body-sm"
                      color="muted"
                      className="font-mono"
                    >
                      {hidden.size}
                    </Typography>{" "}
                    {hidden.size === 1 ? "owner" : "owners"} you asked before{" "}
                    {hidden.size === 1 ? "is" : "are"} hidden
                  </Typography>
                </View>
              ) : null}
            </View>
          ) : (
            <Typography.Heading type="h5">Owners near you</Typography.Heading>
          )}
          <View className="gap-2">
            {eligibleOwners.map((owner) => {
              const isSelected = chosen.includes(owner.id);
              const isDisabled = !isSelected && isFull;
              return (
                <Card
                  key={owner.id}
                  variant={isDisabled ? "secondary" : "default"}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={owner.name}
                    accessibilityState={{
                      checked: isSelected,
                      disabled: isDisabled,
                    }}
                    disabled={isDisabled}
                    onPress={() => toggle(owner.id, !isSelected)}
                    className="min-h-11 flex-row items-center gap-3"
                  >
                    <Host matchContents seedColor={accent}>
                      <Checkbox
                        value={isSelected}
                        disabled={isDisabled}
                        onValueChange={(next) => toggle(owner.id, next)}
                      />
                    </Host>
                    <Avatar
                      size="md"
                      alt={owner.name}
                      color={isSelected ? "accent" : "default"}
                    >
                      <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
                    </Avatar>
                    <View className="flex-1">
                      <View className="flex-row justify-between gap-2">
                        <Typography weight="medium">{owner.name}</Typography>
                        <Typography
                          type="body-sm"
                          color="muted"
                          className="font-mono"
                        >
                          {owner.distance}
                        </Typography>
                      </View>
                      <Typography type="body-xs" color="muted">
                        {owner.area} · {owner.printer} ·{" "}
                        <Typography
                          type="body-xs"
                          color="muted"
                          className="font-mono"
                        >
                          {owner.prints}
                        </Typography>{" "}
                        prints
                      </Typography>
                      <Typography type="body-xs" className="text-success">
                        {items.length === 2 ? (
                          "Can print both models"
                        ) : (
                          <>
                            Can print all{" "}
                            <Typography
                              type="body-xs"
                              className="font-mono text-success"
                            >
                              {items.length}
                            </Typography>{" "}
                            models
                          </>
                        )}
                      </Typography>
                    </View>
                  </Pressable>
                </Card>
              );
            })}

            {lockedOwners.map(({ owner, reason }) => (
              <Card key={owner.id} variant="secondary">
                <View
                  accessible
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${owner.name}, ${reason}`}
                  accessibilityState={{ checked: false, disabled: true }}
                  className="min-h-11 flex-row items-center gap-3"
                >
                  <Host matchContents seedColor={accent}>
                    <Checkbox value={false} disabled onValueChange={() => {}} />
                  </Host>
                  <Avatar size="md" alt={owner.name}>
                    <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
                  </Avatar>
                  <View className="flex-1">
                    <View className="flex-row justify-between gap-2">
                      <Typography weight="medium" color="muted">
                        {owner.name}
                      </Typography>
                      <Typography
                        type="body-sm"
                        color="muted"
                        className="font-mono"
                      >
                        {owner.distance}
                      </Typography>
                    </View>
                    <Typography type="body-xs" color="muted">
                      {owner.area} · {owner.printer}
                    </Typography>
                    <Typography type="body-xs" color="muted">
                      {reason}
                    </Typography>
                  </View>
                </View>
              </Card>
            ))}
          </View>

          {order ? (
            <>
              <Typography type="body-xs" color="muted">
                Only owners who can print {allModels} models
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
          ) : (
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
                    {ineligibleOwners.map((other) => (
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
                            {other.area} ·{" "}
                            <Typography
                              type="body-xs"
                              color="muted"
                              className="font-mono"
                            >
                              {other.distance}
                            </Typography>{" "}
                            · {other.reason}
                          </Typography>
                        </View>
                      </View>
                    ))}
                  </View>
                </RNHostView>
              </Collapsible>
            </Host>
          )}
        </View>
      </ScrollView>

      <View
        className="gap-2 border-t border-border bg-surface px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <View className="flex-row items-center justify-between gap-2">
          <Typography
            type="body-sm"
            weight="medium"
            accessibilityRole="text"
            accessibilityLiveRegion="polite"
          >
            <Typography type="body-sm" weight="medium" className="font-mono">
              {count}
            </Typography>{" "}
            of{" "}
            <Typography type="body-sm" weight="medium" className="font-mono">
              {max}
            </Typography>{" "}
            chosen
          </Typography>
          <Typography type="body-xs" color="muted">
            {isFull ? (
              "Untick one to swap"
            ) : order ? (
              <>First to accept prints {allModels}</>
            ) : (
              "First to accept gets the job"
            )}
          </Typography>
        </View>
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button variant="filled" disabled={count === 0} onPress={sendRequest}>
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              {count === 0
                ? "Send request"
                : `Send request to ${count} ${count === 1 ? "owner" : "owners"}`}
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
