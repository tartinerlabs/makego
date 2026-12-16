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
  Card,
  Separator,
  Typography,
  useThemeColor,
} from "heroui-native";
import { EmptyState } from "heroui-native-pro";
import { Fragment } from "react";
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
  const [accent, muted] = useThemeColor(["accent", "muted"]);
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

  const stats = [
    { value: String(owner.prints), label: "orders done" },
    ...(owner.yearsExperience !== undefined
      ? [
          {
            value: String(owner.yearsExperience),
            label: owner.yearsExperience === 1 ? "year making" : "years making",
          },
        ]
      : []),
    ...(owner.makerSince
      ? [{ value: owner.makerSince, label: "on Tinkroo since" }]
      : []),
  ];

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
        contentContainerClassName="w-full max-w-2xl self-center gap-5 p-4 pt-6"
      >
        <View className="flex-row items-center gap-4">
          <Avatar size="lg" alt={name}>
            <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
          </Avatar>
          <View className="flex-1 gap-0.5">
            <Typography.Heading type="h4" accessibilityRole="header">
              {name}
            </Typography.Heading>
            <Typography type="body-sm" color="muted">
              {owner.area} · {owner.distance} away
            </Typography>
          </View>
        </View>

        <View className="flex-row gap-3">
          {stats.map((stat) => (
            <View
              key={stat.label}
              accessible
              accessibilityLabel={`${stat.value} ${stat.label}`}
              className="flex-1 gap-0.5 rounded-2xl bg-surface-secondary p-3"
            >
              <Typography
                weight="semibold"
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

        {owner.hours ? (
          <View className="gap-1">
            <Typography type="body-sm" weight="medium" color="muted">
              Opening hours
            </Typography>
            <Typography>{owner.hours}</Typography>
          </View>
        ) : null}

        {printers.length > 0 ? (
          <View className="gap-2">
            <Typography type="body-sm" weight="medium" color="muted">
              {printers.length === 1 ? "Printer" : "Printers"}
            </Typography>
            <Card accessibilityLabel={`${shortName}’s printers`}>
              <Card.Body className="gap-3">
                {printers.map((printer, index) => (
                  <Fragment key={`${printer.name}-${index}`}>
                    {index > 0 ? <Separator /> : null}
                    <View className="gap-0.5">
                      <Typography weight="medium">{printer.name}</Typography>
                      <Typography
                        type="body-sm"
                        color="muted"
                        accessibilityLabel={`Prints up to ${printer.size}`}
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        Up to {printer.size}
                      </Typography>
                    </View>
                  </Fragment>
                ))}
              </Card.Body>
            </Card>
          </View>
        ) : null}

        {stock.length > 0 ? (
          <View className="gap-2">
            <Typography type="body-sm" weight="medium" color="muted">
              Materials and colours in stock
            </Typography>
            <Card accessibilityLabel="Materials and colours in stock">
              <Card.Body className="gap-3">
                {stock.map((item, index) => (
                  <Fragment key={item.material}>
                    {index > 0 ? <Separator /> : null}
                    <View
                      accessible
                      accessibilityLabel={`${item.material}: ${item.colours.map((c) => c.name).join(", ")}`}
                      className="gap-2"
                    >
                      <Typography weight="medium">{item.material}</Typography>
                      <View className="flex-row flex-wrap gap-x-3 gap-y-1.5">
                        {item.colours.map((colour) => (
                          <View
                            key={colour.id}
                            className="flex-row items-center gap-1.5"
                          >
                            <View
                              className="size-2.5 rounded-full border border-border"
                              // The filament's own colour (data, not a theme colour).
                              style={{ backgroundColor: colour.hex }}
                            />
                            <Typography type="body-sm" color="muted">
                              {colour.name}
                            </Typography>
                          </View>
                        ))}
                      </View>
                    </View>
                  </Fragment>
                ))}
              </Card.Body>
            </Card>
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
