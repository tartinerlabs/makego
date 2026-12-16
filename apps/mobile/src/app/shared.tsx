import { Button, Host, Text } from "@expo/ui";
import {
  contentShape,
  controlSize,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { ModelTile } from "@mobile/components/model-tile";
import { useSaved } from "@mobile/data/store";
import { authClient } from "@mobile/lib/auth-client";
import brand from "@repo/brand";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Card,
  PressableFeedback,
  Typography,
  useThemeColor,
} from "heroui-native";
import { useEffect } from "react";
import { Linking, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const fullWidth = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [];
const largeButton = Platform.OS === "ios" ? [controlSize("large")] : [];
/** Gives the small text buttons a 44pt tap target. */
const tapTarget =
  Platform.OS === "ios"
    ? [frame({ minHeight: 44 }), contentShape(shapes.rectangle())]
    : [];

export default function SharedScreen() {
  const { modelId } = useLocalSearchParams<{ modelId?: string }>();
  const insets = useSafeAreaInsets();
  const saved = useSaved();
  const { data } = authClient.useSession();
  // Logged in only when the session carries a user; the client can return
  // an object without one (e.g. when the API is unreachable).
  const session = data?.user ? data : null;
  const [accent, link, accentForeground] = useThemeColor([
    "accent",
    "link",
    "accent-foreground",
  ]);

  const model =
    (modelId ? saved.get(modelId) : undefined) ??
    (saved.isLoaded ? saved.models[0] : undefined);

  useEffect(() => {
    if (saved.isLoaded && !model) router.back();
  }, [saved.isLoaded, model]);

  if (!model) return <View className="flex-1 bg-background" />;

  return (
    <View className="bg-background">
      <View className="flex-row items-center justify-end px-2 pt-3">
        <PressableFeedback
          accessibilityRole="button"
          onPress={() => router.back()}
          className="min-h-11 justify-center px-2"
        >
          <Typography weight="semibold" className="text-link">
            Done
          </Typography>
        </PressableFeedback>
      </View>
      <View className="items-center gap-4 px-6">
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          className="pb-4"
        >
          <View style={{ transform: [{ rotate: "-3deg" }] }}>
            <ModelTile
              image={model.image}
              hex={model.hex}
              size={220}
              kind={model.url ? "link" : "file"}
            />
          </View>
          <View className="absolute -right-3.5 -bottom-1 size-14 items-center justify-center rounded-full border-[5px] border-background bg-accent">
            <SymbolView
              name={{ ios: "checkmark", android: "check" }}
              size={22}
              weight="bold"
              tintColor={accentForeground}
              accessible={false}
            />
          </View>
        </View>

        <View className="items-center gap-2 px-2">
          <Typography.Heading
            type="h2"
            align="center"
            accessibilityRole="header"
          >
            Saved to {brand.name}
          </Typography.Heading>
          <Typography.Paragraph type="body-sm" color="muted" align="center">
            {session
              ? "It's in Saved. Add it to your cart when you're ready."
              : "Saved on this phone. Log in when you're ready to order."}
          </Typography.Paragraph>
        </View>

        <Card className="w-full rounded-2xl">
          <Card.Body className="flex-row items-center gap-3">
            <View className="flex-1 gap-0.5">
              <Typography weight="semibold">{model.name}</Typography>
              <Typography type="body-sm" color="muted">
                {model.size ? `${model.source} · ${model.size}` : model.source}
              </Typography>
            </View>
            {model.url ? (
              <Host
                matchContents
                seedColor={link}
                accessible
                accessibilityRole="link"
                accessibilityLabel={`Open ${model.name} on ${model.source}`}
              >
                <Button
                  variant="text"
                  onPress={() => model.url && Linking.openURL(model.url)}
                >
                  <Text textStyle={{ color: link }} modifiers={tapTarget}>
                    Open link
                  </Text>
                </Button>
              </Host>
            ) : null}
          </Card.Body>
        </Card>
      </View>

      <View
        className="bg-background px-4 pt-5"
        style={{ paddingBottom: insets.bottom + 12 }}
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
            modifiers={largeButton}
          >
            <Text style={{ width: "100%" }} modifiers={fullWidth}>
              Add to cart
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
