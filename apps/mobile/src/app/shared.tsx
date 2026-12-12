import { Button, Host, Text } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { ModelTile } from "@mobile/components/model-tile";
import { models } from "@mobile/data/mock";
import { useSaved } from "@mobile/data/store";
import { authClient } from "@mobile/lib/auth-client";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Card, Typography, useThemeColor } from "heroui-native";
import { useEffect } from "react";
import { Text as NativeText, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const fullWidth = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [];

export default function SharedScreen() {
  const { modelId } = useLocalSearchParams<{ modelId?: string }>();
  const insets = useSafeAreaInsets();
  const saved = useSaved();
  const { data } = authClient.useSession();
  // Logged in only when the session carries a user; the client can return
  // an object without one (e.g. when the API is unreachable).
  const session = data?.user ? data : null;
  const [accent, accentForeground, link] = useThemeColor([
    "accent",
    "accent-foreground",
    "link",
  ]);

  const model =
    models.find((m) => m.id === modelId) ??
    (saved.isLoaded ? saved.models[0] : undefined);

  useEffect(() => {
    if (saved.isLoaded && !model) router.back();
  }, [saved.isLoaded, model]);

  if (!model) return <View className="flex-1 bg-background" />;

  return (
    <View className="bg-background">
      <View className="items-center gap-4 px-4 pt-8">
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          className="pb-2"
        >
          <View style={{ transform: [{ rotate: "-3deg" }] }}>
            <ModelTile image={model.image} hex={model.hex} size={144} />
          </View>
          <View className="absolute -bottom-2 -right-4 size-14 items-center justify-center rounded-full border-4 border-background bg-accent">
            <SymbolView
              name={{ ios: "checkmark", android: "check" }}
              size={22}
              weight="bold"
              tintColor={accentForeground}
            />
          </View>
        </View>

        <View className="items-center gap-1.5 px-2">
          <Typography.Heading
            type="h2"
            align="center"
            accessibilityRole="header"
          >
            Saved to <NativeText className="text-link">MakeGo</NativeText>
          </Typography.Heading>
          <Typography.Paragraph type="body-sm" color="muted" align="center">
            {session
              ? "It's in Saved. Add it to your cart when you're ready."
              : "Saved on this phone. Log in when you're ready to order."}
          </Typography.Paragraph>
        </View>

        <Card className="w-full">
          <Card.Body className="gap-0.5">
            <Typography weight="semibold">{model.name}</Typography>
            <Typography type="body-sm" color="muted">
              {model.source} · {model.size}
            </Typography>
          </Card.Body>
        </Card>
      </View>

      <View
        className="gap-1 bg-background px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 8 }}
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
            <Text style={{ width: "100%" }} modifiers={fullWidth}>
              Add to cart
            </Text>
          </Button>
        </Host>
        <Host
          matchContents={{ vertical: true }}
          seedColor={link}
          style={{ width: "100%" }}
        >
          <Button
            variant="text"
            onPress={() => router.back()}
            style={{ height: 44 }}
          >
            <Text
              textStyle={{ color: link }}
              style={{ width: "100%" }}
              modifiers={fullWidth}
            >
              Done
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
