import {
  Button,
  Checkbox,
  Collapsible,
  Host,
  RNHostView,
  Text,
} from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { router } from "expo-router";
import {
  Avatar,
  Card,
  Separator,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ModelTile } from "@/components/model-tile";
import {
  colours,
  customer,
  ineligibleOwners,
  MAX_OWNERS_FIRST_ROUND,
  owners,
  savedModels,
} from "@/data/mock";
import { useCart } from "@/data/store";

export default function ChooseOwnersScreen() {
  const { lines, clear } = useCart();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const [accent, muted] = useThemeColor(["accent", "muted"]);
  const [chosen, setChosen] = useState(["junhao", "siti"]);
  const [isIneligibleOpen, setIsIneligibleOpen] = useState(false);

  const items = lines.flatMap((line) => {
    const model = savedModels.find((m) => m.id === line.modelId);
    const colour = colours.find((c) => c.id === line.colourId);
    return model && colour ? [{ line, model, colour }] : [];
  });
  const pieces = lines.reduce((sum, line) => sum + line.qty, 0);
  const combos = [
    ...new Set(
      items.map(({ line, colour }) => `${line.material} ${colour.name}`),
    ),
  ];
  const largest = Math.max(
    0,
    ...items.map(({ model }) => Number.parseInt(model.size, 10) || 0),
  );

  const count = chosen.length;
  const isFull = count >= MAX_OWNERS_FIRST_ROUND;

  const toggle = (ownerId: string, isSelected: boolean) =>
    setChosen((current) =>
      isSelected
        ? current.length < MAX_OWNERS_FIRST_ROUND
          ? [...current, ownerId]
          : current
        : current.filter((id) => id !== ownerId),
    );

  const sendRequest = () => {
    clear();
    router.dismissAll();
    router.navigate({
      pathname: "/orders/[orderId]",
      params: { orderId: "mg-1052" },
    });
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="p-4 gap-4"
      >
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

        <Card accessibilityLabel="Cart summary">
          <Card.Body className="gap-3">
            <View className="flex-row items-center gap-3">
              <View className="flex-row">
                {items.slice(0, 3).map(({ line, colour }, index) => (
                  <View
                    key={line.modelId}
                    className={index > 0 ? "-ml-4" : undefined}
                  >
                    <ModelTile hex={colour.hex} size={40} />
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
            </View>
            <Separator />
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
          </Card.Body>
        </Card>

        <View className="gap-3">
          <Typography.Heading type="h5">Owners near you</Typography.Heading>
          <View className="gap-2">
            {owners.map((owner) => {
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
                        Can print all{" "}
                        <Typography
                          type="body-xs"
                          className="font-mono text-success"
                        >
                          {items.length}
                        </Typography>{" "}
                        models
                      </Typography>
                    </View>
                  </Pressable>
                </Card>
              );
            })}
          </View>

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
              {MAX_OWNERS_FIRST_ROUND}
            </Typography>{" "}
            chosen
          </Typography>
          <Typography type="body-xs" color="muted">
            {isFull ? "Untick one to swap" : "First to accept gets the job"}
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
