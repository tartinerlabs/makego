import { Button, Host, Text } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { ModelTile } from "@mobile/components/model-tile";
import { savedModels } from "@mobile/data/mock";
import { router } from "expo-router";
import { Chip, Typography, useThemeColor } from "heroui-native";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SharedScreen() {
  const insets = useSafeAreaInsets();
  const accent = useThemeColor("accent");
  const model = savedModels[0];

  return (
    <View className="flex-1 bg-background">
      <View className="flex-1 gap-4 p-4 pt-6">
        <Chip variant="soft" color="success" className="self-start">
          <Chip.Label>Saved from {model.source}</Chip.Label>
        </Chip>

        <View className="flex-row items-center gap-4">
          <ModelTile image={model.image} hex={model.hex} size={112} />
          <View className="flex-1 gap-1">
            <Typography.Heading type="h4">{model.name}</Typography.Heading>
            <Typography.Paragraph type="body-sm" color="muted">
              {model.parts} {model.parts === 1 ? "part" : "parts"} ·{" "}
              {model.size}
            </Typography.Paragraph>
            <View className="flex-row items-start gap-1.5">
              <View
                className={`mt-1.5 size-2 rounded-full ${model.fit.ok ? "bg-success" : "bg-warning"}`}
              />
              <Typography.Paragraph
                type="body-sm"
                color={model.fit.ok ? "muted" : undefined}
                className={model.fit.ok ? "flex-1" : "flex-1 text-warning"}
              >
                {model.fit.message}
              </Typography.Paragraph>
            </View>
          </View>
        </View>

        <Typography.Paragraph type="body-sm" color="muted">
          It’s in Saved now. Nothing is sent for printing until you check out
          your cart.
        </Typography.Paragraph>
      </View>

      <View
        className="gap-2 border-t border-border bg-background px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="filled"
            onPress={() =>
              router.replace({
                pathname: "/add-to-cart/[modelId]",
                params: { modelId: model.id },
              })
            }
            style={{ height: 48 }}
          >
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              Add to cart
            </Text>
          </Button>
        </Host>
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="outlined"
            onPress={() => router.back()}
            style={{ height: 48 }}
          >
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              Keep in Saved
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
