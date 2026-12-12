import { Button, Host, Text } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { ShareSteps } from "@mobile/components/share-steps";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Typography, useThemeColor } from "heroui-native";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const sites = ["Printables", "MakerWorld", "Thingiverse"];

export default function HowToShareScreen() {
  const insets = useSafeAreaInsets();
  const [accent, success] = useThemeColor(["accent", "success"]);

  return (
    <View
      className="gap-5 bg-background px-4 pt-8"
      style={{ paddingBottom: insets.bottom + 12 }}
    >
      <Typography.Heading type="h3" accessibilityRole="header">
        How to add models
      </Typography.Heading>

      <ShareSteps />

      <View className="gap-2">
        <Typography type="body-sm" weight="semibold" color="muted">
          Sites that work
        </Typography>
        {sites.map((site) => (
          <View key={site} className="flex-row items-center gap-2">
            <SymbolView
              name={{ ios: "checkmark.circle.fill", android: "check_circle" }}
              size={18}
              tintColor={success}
              accessible={false}
            />
            <Typography>{site}</Typography>
          </View>
        ))}
        <Typography.Paragraph type="body-sm" color="muted">
          Other sites: download the file and use Upload a file.
        </Typography.Paragraph>
      </View>

      <Host
        matchContents={{ vertical: true }}
        seedColor={accent}
        style={{ width: "100%" }}
      >
        <Button
          variant="filled"
          onPress={() => router.back()}
          style={{ height: 48 }}
        >
          <Text
            style={{ width: "100%" }}
            modifiers={
              Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
            }
          >
            Done
          </Text>
        </Button>
      </Host>
    </View>
  );
}
