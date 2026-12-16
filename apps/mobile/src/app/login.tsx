import { Button, Host, Text } from "@expo/ui";
import {
  contentShape,
  controlSize,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useGoogleLogin } from "@mobile/lib/login";
import brand from "@repo/brand";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { Typography, useThemeColor } from "heroui-native";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const openWeb = (path: string) =>
  openBrowserAsync(`${process.env.EXPO_PUBLIC_API_URL}${path}`).catch(() => {});

export default function LoginScreen() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const isCart = reason === "cart";
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [accent, link] = useThemeColor(["accent", "link"]);
  // Close only if this sheet is still showing: the screen that opened it may
  // already have moved on once the session appeared.
  const [isPending, login] = useGoogleLogin(() => {
    if (navigation.isFocused()) router.back();
  });

  return (
    <View
      className="gap-4 bg-background px-4 pt-6"
      style={{ paddingBottom: insets.bottom + 8 }}
    >
      <View className="gap-2 px-2">
        <Typography.Heading type="h3" accessibilityRole="header">
          {isCart ? "Log in to send " : "Log in to "}
          <Typography.Heading type="h3" className="text-link">
            {isCart ? "requests" : brand.name}
          </Typography.Heading>
        </Typography.Heading>
        <Typography color="muted">
          {isCart
            ? "Your saved models come with you. New here? This creates your account."
            : "Log in to order prints. Your saved models come with you."}
        </Typography>
        {isCart ? (
          <Typography color="muted">
            Makers see your first name only after they accept.
          </Typography>
        ) : null}
      </View>

      <Host
        matchContents={{ vertical: true }}
        seedColor={accent}
        style={{ width: "100%" }}
      >
        <Button
          variant="filled"
          disabled={isPending}
          onPress={login}
          modifiers={Platform.OS === "ios" ? [controlSize("large")] : []}
        >
          <Text
            style={{ width: "100%" }}
            modifiers={
              Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
            }
          >
            {isPending ? "Logging in…" : "Log in with Google"}
          </Text>
        </Button>
      </Host>

      <Typography color="muted" className="px-2 text-center text-sm">
        By logging in you agree to the{" "}
        <Typography
          className="text-sm text-link"
          accessibilityRole="link"
          onPress={() => openWeb("/terms")}
        >
          Terms
        </Typography>{" "}
        and{" "}
        <Typography
          className="text-sm text-link"
          accessibilityRole="link"
          onPress={() => openWeb("/privacy")}
        >
          Privacy Policy
        </Typography>
        .
      </Typography>

      <View className="items-center">
        <Host matchContents seedColor={link}>
          <Button variant="text" onPress={() => router.back()}>
            <Text
              textStyle={{ color: link, fontWeight: "600" }}
              modifiers={
                Platform.OS === "ios"
                  ? [
                      frame({ minHeight: 44, minWidth: 88 }),
                      contentShape(shapes.rectangle()),
                    ]
                  : []
              }
            >
              Not now
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
