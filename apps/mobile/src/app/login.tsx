import { Button, Host, Text } from "@expo/ui";
import { controlSize, frame } from "@expo/ui/swift-ui/modifiers";
import { useGoogleLogin } from "@mobile/lib/login";
import brand from "@repo/brand";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { SymbolView } from "expo-symbols";
import { openBrowserAsync } from "expo-web-browser";
import { PressableFeedback, Typography, useThemeColor } from "heroui-native";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const openWeb = (path: string) =>
  openBrowserAsync(`${process.env.EXPO_PUBLIC_API_URL}${path}`).catch(() => {});

export default function LoginScreen() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const isCart = reason === "cart";
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [accent, foreground] = useThemeColor(["accent", "foreground"]);
  // Close only if this sheet is still showing: the screen that opened it may
  // already have moved on once the session appeared.
  const [isPending, login] = useGoogleLogin(() => {
    if (navigation.isFocused()) router.back();
  });

  return (
    <View
      className="gap-4 bg-background px-4 pt-4"
      style={{ paddingBottom: insets.bottom + 8 }}
    >
      <View className="flex-row items-start gap-3">
        <View className="flex-1 gap-1.5">
          <Typography.Heading type="h3" accessibilityRole="header">
            {isCart ? "Log in to send requests" : `Log in to ${brand.name}`}
          </Typography.Heading>
          <Typography type="body-sm" color="muted">
            {isCart
              ? "Your saved models come with you. Makers see your first name only after they accept."
              : "Log in to order prints. Your saved models come with you."}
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
            {isPending ? "Logging in…" : "Continue with Google"}
          </Text>
        </Button>
      </Host>

      <Typography color="muted" className="px-2 text-center text-sm">
        By continuing you agree to the{" "}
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
    </View>
  );
}
