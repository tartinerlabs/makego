import { Button, Host, Text } from "@expo/ui";
import { controlSize, frame } from "@expo/ui/swift-ui/modifiers";
import { MAX_OWNERS_FIRST_ROUND } from "@mobile/data/mock";
import { toOwner } from "@mobile/data/orders";
import { useTRPC } from "@mobile/lib/trpc";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Avatar,
  PressableFeedback,
  Typography,
  useThemeColor,
} from "heroui-native";
import { EmptyState } from "heroui-native-pro";
import { ActivityIndicator, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Large native control size for the filled primary button. */
const large = Platform.OS === "ios" ? [controlSize("large")] : [];

/** "Jun Hao T." -> "Jun Hao": first names only in copy. */
const firstName = (name: string) => name.replace(/ \S+\.$/, "");

export default function MakerProfileScreen() {
  const { makerId, state = "locked" } = useLocalSearchParams<{
    makerId: string;
    /** The maker's row on Choose makers: picked, open to pick, full or locked. */
    state?: "picked" | "open" | "full" | "locked";
  }>();
  const trpc = useTRPC();
  const insets = useSafeAreaInsets();
  const [accent, muted, foreground] = useThemeColor([
    "accent",
    "muted",
    "foreground",
  ]);
  const maker = useQuery(trpc.makers.byId.queryOptions({ id: makerId }));

  if (maker.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-4">
        <ActivityIndicator accessibilityLabel="Loading the maker's profile" />
      </View>
    );
  }

  if (maker.error || !maker.data) {
    return (
      <ScrollView
        className="bg-background"
        contentContainerClassName="flex-grow justify-center p-4"
      >
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <SymbolView
                name="person.crop.circle"
                size={26}
                tintColor={muted}
              />
            </EmptyState.Media>
            <EmptyState.Title className="font-semibold">
              {maker.error
                ? "Couldn’t load this maker"
                : "This maker isn’t available"}
            </EmptyState.Title>
            <EmptyState.Description>
              {maker.error
                ? "Check your connection and try again."
                : "Choose another maker from the list."}
            </EmptyState.Description>
          </EmptyState.Header>
          {maker.error ? (
            <EmptyState.Content>
              <Host matchContents seedColor={accent}>
                <Button
                  variant="filled"
                  label="Try again"
                  disabled={maker.isFetching}
                  onPress={() => maker.refetch()}
                  modifiers={large}
                />
              </Host>
            </EmptyState.Content>
          ) : null}
        </EmptyState>
      </ScrollView>
    );
  }

  const owner = toOwner(maker.data);
  const name = owner.displayName ?? owner.name;
  const shortName = owner.displayName ?? firstName(owner.name);
  const printers = owner.printers ?? [];
  const stock = owner.stock ?? [];

  // Zeros read as a warning; a maker with no orders yet is just new.
  const stats = [
    owner.prints > 0
      ? { value: String(owner.prints), label: "orders done" }
      : { value: "New maker", label: "first orders soon" },
    ...(owner.makerSince
      ? [{ value: owner.makerSince, label: "making since" }]
      : []),
  ];
  // One row of swatches for every material, as the board shows it.
  const swatches = [
    ...new Map(
      stock.flatMap((item) => item.colours).map((c) => [c.id, c]),
    ).values(),
  ];
  const materials = stock.map((item) => item.material).join(" and ");

  // Back to Choose makers with the choice; that screen keeps the selection.
  const choose = (picked: boolean) =>
    router.dismissTo({
      pathname: "/cart/choose-owners",
      params: {
        pick: owner.id,
        picked: picked ? "1" : "0",
        pickedAt: String(Date.now()),
      },
    });

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="bg-background"
        contentContainerClassName="w-full max-w-2xl self-center gap-4 p-4 pt-6"
      >
        <View className="flex-row items-center gap-3.5">
          <Avatar size="lg" alt={name}>
            <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
          </Avatar>
          <View className="flex-1 gap-0.5">
            <Typography.Heading type="h3" accessibilityRole="header">
              {name}
            </Typography.Heading>
            <Typography type="body-sm" color="muted">
              {owner.area}, {owner.distance} away
            </Typography>
          </View>
          <PressableFeedback
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => router.back()}
            className="size-11 items-center justify-center rounded-full bg-surface-secondary"
          >
            <SymbolView
              name={{ ios: "xmark", android: "close" }}
              size={16}
              weight="semibold"
              tintColor={foreground}
              accessible={false}
            />
          </PressableFeedback>
        </View>

        <View className="flex-row border-y border-border py-3.5">
          {stats.map((stat, index) => (
            <View
              key={stat.label}
              accessible
              accessibilityLabel={`${stat.value}, ${stat.label}`}
              className={`flex-1 gap-0.5 ${index > 0 ? "border-l border-border pl-3.5" : ""}`}
            >
              <Typography
                weight="bold"
                className="text-lg"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {stat.value}
              </Typography>
              <Typography type="body-xs" color="muted">
                {stat.label}
              </Typography>
            </View>
          ))}
        </View>

        {printers.length > 0 ? (
          <View className="gap-2">
            <Typography type="body-sm" weight="semibold">
              {printers.length === 1 ? "Printer" : "Printers"}
            </Typography>
            {printers.map((printer, index) => (
              <View
                key={`${printer.name}-${index}`}
                accessible
                accessibilityLabel={`${printer.name}, prints up to ${printer.size}`}
                className="flex-row items-center gap-2.5"
              >
                <Typography className="flex-1">{printer.name}</Typography>
                <Typography
                  type="body-sm"
                  color="muted"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {printer.size}
                </Typography>
              </View>
            ))}
          </View>
        ) : null}

        {swatches.length > 0 ? (
          <View
            accessible
            accessibilityLabel={`${materials} in ${swatches.map((c) => c.name).join(", ")}`}
            className="gap-2"
          >
            <Typography type="body-sm" weight="semibold">
              {materials} in
            </Typography>
            <View className="flex-row flex-wrap gap-2">
              {swatches.map((colour) => (
                <View
                  key={colour.id}
                  className="size-[22px] rounded-full border border-border"
                  // The filament's own colour (data, not a theme colour).
                  style={{ backgroundColor: colour.hex }}
                />
              ))}
            </View>
          </View>
        ) : null}

        {owner.hours ? (
          <View className="gap-1">
            <Typography type="body-sm" weight="semibold">
              Opening hours
            </Typography>
            <Typography>{owner.hours}</Typography>
          </View>
        ) : null}

        {state === "locked" ? (
          <Typography type="body-sm" color="muted">
            {shortName} can’t print everything in your cart, so you can’t pick
            them this time.
          </Typography>
        ) : null}
      </ScrollView>

      {state === "locked" ? null : (
        <View
          className="gap-2 border-t border-border bg-background px-4 pt-3"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          {state === "full" ? (
            <Typography type="body-sm" color="muted" align="center">
              You can pick up to {MAX_OWNERS_FIRST_ROUND}. Untick one to swap.
            </Typography>
          ) : null}
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}
          >
            <Button
              variant={state === "picked" ? "outlined" : "filled"}
              disabled={state === "full"}
              onPress={() => choose(state !== "picked")}
              modifiers={large}
            >
              <Text
                style={{ width: "100%" }}
                modifiers={
                  Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                }
              >
                {state === "picked"
                  ? `Untick ${shortName}`
                  : `Pick ${shortName}`}
              </Text>
            </Button>
          </Host>
        </View>
      )}
    </View>
  );
}
