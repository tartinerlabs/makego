import { Button, Host, Text } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { router } from "expo-router";
import {
  Card,
  Separator,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { EmptyState, NumberStepper } from "heroui-native-pro";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ModelTile } from "@/components/model-tile";
import { colours, customer, formatMinutes, models, owners } from "@/data/mock";
import { useCart } from "@/data/store";

export default function CartScreen() {
  const { lines, setQty, remove } = useCart();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const accent = useThemeColor("accent");

  const items = lines.flatMap((line) => {
    const model = models.find((m) => m.id === line.modelId);
    const colour = colours.find((c) => c.id === line.colourId);
    return model && colour ? [{ line, model, colour }] : [];
  });

  const pieces = items.reduce((sum, { line }) => sum + line.qty, 0);
  const grams = items.reduce(
    (sum, { line, model }) => sum + model.grams * line.qty,
    0,
  );
  const minutes = items.reduce(
    (sum, { line, model }) => sum + model.minutes * line.qty,
    0,
  );

  const showComingSoon = () =>
    toast.show({
      label: "Changing your postal code is coming soon",
    });

  if (items.length === 0) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="p-4 gap-4"
      >
        <Typography.Paragraph color="muted">
          Everything here goes to one owner as one request: one pickup, one
          chat.
        </Typography.Paragraph>
        <Card>
          <EmptyState>
            <EmptyState.Header>
              <EmptyState.Title>Your cart is empty</EmptyState.Title>
              <EmptyState.Description>
                Models you add from Saved show up here, ready to send to an
                owner as one request.
              </EmptyState.Description>
            </EmptyState.Header>
            <EmptyState.Content>
              <Host matchContents seedColor={accent}>
                <Button
                  variant="filled"
                  label="Go to Saved"
                  onPress={() => router.push("/saved")}
                />
              </Host>
            </EmptyState.Content>
          </EmptyState>
        </Card>
      </ScrollView>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="p-4 gap-4"
      >
        <Typography.Paragraph color="muted">
          Everything here goes to one owner as one request: one pickup, one
          chat.
        </Typography.Paragraph>

        <View className="gap-3">
          {items.map(({ line, model, colour }) => (
            <Card key={line.modelId} accessibilityLabel={model.name}>
              <Card.Body className="gap-3">
                <View className="flex-row gap-3">
                  <ModelTile hex={colour.hex} />
                  <View className="flex-1">
                    <Card.Title>{model.name}</Card.Title>
                    <View className="flex-row items-center gap-1">
                      <Typography.Paragraph type="body-sm" color="muted">
                        {line.material} · {colour.name} ·
                      </Typography.Paragraph>
                      <Host
                        matchContents
                        seedColor={accent}
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel={`Edit options for ${model.name}`}
                      >
                        <Button
                          variant="text"
                          label="Edit"
                          onPress={() =>
                            router.push({
                              pathname: "/add-to-cart/[modelId]",
                              params: { modelId: model.id },
                            })
                          }
                        />
                      </Host>
                    </View>
                    <Typography.Paragraph
                      type="body-sm"
                      color="muted"
                      className="font-mono"
                    >
                      {model.size}
                    </Typography.Paragraph>
                  </View>
                  <Host
                    matchContents
                    seedColor={accent}
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${model.name}`}
                  >
                    <Button
                      variant="text"
                      label="Remove"
                      onPress={() => remove(line.modelId)}
                    />
                  </Host>
                </View>
                <View className="flex-row items-center justify-between gap-2">
                  <NumberStepper
                    value={line.qty}
                    minValue={1}
                    maxValue={20}
                    onValueChange={(qty) => setQty(line.modelId, qty)}
                    accessibilityLabel={`Quantity of ${model.name}`}
                  >
                    <NumberStepper.DecrementButton
                      accessibilityLabel={`One fewer ${model.name}`}
                    />
                    <NumberStepper.Value className="font-mono" />
                    <NumberStepper.IncrementButton
                      accessibilityLabel={`One more ${model.name}`}
                    />
                  </NumberStepper>
                  <Typography.Paragraph
                    type="body-sm"
                    color="muted"
                    className="font-mono"
                  >
                    {model.grams * line.qty} g ·{" "}
                    {formatMinutes(model.minutes * line.qty)}
                  </Typography.Paragraph>
                </View>
              </Card.Body>
            </Card>
          ))}
        </View>

        <Card accessibilityLabel="Request summary">
          <Card.Body className="gap-3">
            <View className="flex-row justify-between gap-2">
              <Typography.Paragraph type="body-sm" color="muted">
                Models
              </Typography.Paragraph>
              <Typography.Paragraph type="body-sm" className="font-mono">
                {items.length}
              </Typography.Paragraph>
            </View>
            <View className="flex-row justify-between gap-2">
              <Typography.Paragraph type="body-sm" color="muted">
                Pieces
              </Typography.Paragraph>
              <Typography.Paragraph type="body-sm" className="font-mono">
                {pieces}
              </Typography.Paragraph>
            </View>
            <View className="flex-row justify-between gap-2">
              <Typography.Paragraph type="body-sm" color="muted">
                Filament
              </Typography.Paragraph>
              <Typography.Paragraph type="body-sm" className="font-mono">
                About {grams} g
              </Typography.Paragraph>
            </View>
            <View className="flex-row justify-between gap-2">
              <Typography.Paragraph type="body-sm" color="muted">
                Printing time
              </Typography.Paragraph>
              <Typography.Paragraph type="body-sm" className="font-mono">
                About {formatMinutes(minutes)}
              </Typography.Paragraph>
            </View>
            <Separator />
            <View className="flex-row flex-wrap items-center gap-1">
              <Typography.Paragraph type="body-sm" color="muted">
                Pickup near{" "}
                <Typography type="body-sm" color="muted" className="font-mono">
                  {customer.postalCode}
                </Typography>{" "}
                · {customer.area} ·
              </Typography.Paragraph>
              <Host
                matchContents
                seedColor={accent}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Change pickup area"
              >
                <Button
                  variant="text"
                  label="Change"
                  onPress={showComingSoon}
                />
              </Host>
            </View>
            <Typography.Paragraph type="body-sm" className="text-success">
              <Typography type="body-sm" className="font-mono text-success">
                {owners.length}
              </Typography>{" "}
              owners near you can print everything here
            </Typography.Paragraph>
          </Card.Body>
        </Card>
      </ScrollView>

      <View
        className="border-t border-border bg-surface px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="filled"
            onPress={() => router.push("/cart/choose-owners")}
          >
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              Choose owners
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
