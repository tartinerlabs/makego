import { Button, Host, Text } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Card, Chip, Typography, useThemeColor, useToast } from "heroui-native";
import { EmptyState } from "heroui-native-pro";
import { Platform, ScrollView, View } from "react-native";

import { ModelTile } from "@/components/model-tile";
import { savedModels } from "@/data/mock";
import { useCart } from "@/data/store";

export default function SavedScreen() {
  const { lines } = useCart();
  const { toast } = useToast();
  const accent = useThemeColor("accent");
  const mutedColor = useThemeColor("muted");

  const inCart = new Set(lines.map((line) => line.modelId));

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="bg-background"
      contentContainerClassName="p-4 gap-4"
    >
      <Typography.Paragraph color="muted">
        Models you&apos;ve shared or uploaded. Add one to your cart when you
        want it printed.
      </Typography.Paragraph>

      {savedModels.length > 0 ? (
        <View className="gap-2">
          <View className="flex-row gap-2">
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ flex: 1 }}
            >
              <Button variant="outlined" onPress={() => router.push("/shared")}>
                <Text
                  style={{ width: "100%" }}
                  modifiers={
                    Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                  }
                >
                  Paste link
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
                onPress={() =>
                  toast.show({ label: "Uploading files is coming soon" })
                }
              >
                <Text
                  style={{ width: "100%" }}
                  modifiers={
                    Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
                  }
                >
                  Upload file
                </Text>
              </Button>
            </Host>
          </View>
          <Typography.Paragraph type="body-sm" color="muted">
            Or tap Share on a model page in Printables, MakerWorld or
            Thingiverse and pick MakeGo.
          </Typography.Paragraph>
        </View>
      ) : null}

      {savedModels.length === 0 ? (
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <SymbolView name="bookmark" size={24} tintColor={mutedColor} />
            </EmptyState.Media>
            <EmptyState.Title>Nothing saved yet</EmptyState.Title>
            <EmptyState.Description>
              Models you share from Printables, MakerWorld or Thingiverse (Share
              &gt; MakeGo) or upload show up here.
            </EmptyState.Description>
          </EmptyState.Header>
          <EmptyState.Content>
            <Host matchContents seedColor={accent}>
              <Button
                variant="filled"
                label="Paste link"
                onPress={() => router.push("/shared")}
              />
            </Host>
          </EmptyState.Content>
        </EmptyState>
      ) : (
        <View className="gap-3">
          {savedModels.map((model) => (
            <Card key={model.id} accessibilityLabel={model.name}>
              <View className="flex-row gap-3">
                <ModelTile hex={model.hex} />
                <View className="flex-1 gap-1">
                  <View className="flex-row items-start justify-between gap-2">
                    <Card.Title className="flex-1">{model.name}</Card.Title>
                    {model.isNew ? (
                      <Chip size="sm" variant="soft" color="accent">
                        <Chip.Label>Just saved</Chip.Label>
                      </Chip>
                    ) : null}
                  </View>
                  <Typography
                    type="body-sm"
                    color="muted"
                    className="font-mono"
                  >
                    {model.source} · {model.size}
                  </Typography>
                  <Typography
                    type="body-sm"
                    className={model.fit.ok ? "text-success" : "text-warning"}
                  >
                    {model.fit.message}
                  </Typography>
                  <View className="mt-2 flex-row justify-end">
                    {inCart.has(model.id) ? (
                      <Host
                        matchContents
                        seedColor={accent}
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel={`${model.name} is in your cart. View cart`}
                      >
                        <Button
                          variant="text"
                          label="In cart"
                          onPress={() => router.push("/cart")}
                        />
                      </Host>
                    ) : (
                      <Host
                        matchContents
                        seedColor={accent}
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel={`Add ${model.name} to cart`}
                      >
                        <Button
                          variant="filled"
                          label="Add to cart"
                          onPress={() =>
                            router.push({
                              pathname: "/add-to-cart/[modelId]",
                              params: { modelId: model.id },
                            })
                          }
                        />
                      </Host>
                    )}
                  </View>
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
