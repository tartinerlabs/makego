import brand from "@repo/brand";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { PressableFeedback, Typography, useThemeColor } from "heroui-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AddModelScreen() {
  const insets = useSafeAreaInsets();
  const [accent, muted] = useThemeColor(["accent", "muted"]);

  return (
    <View
      className="gap-4 bg-background px-4 pt-8"
      style={{ paddingBottom: insets.bottom + 12 }}
    >
      <Typography.Heading type="h3" accessibilityRole="header">
        Add a model
      </Typography.Heading>

      <PressableFeedback
        accessibilityRole="button"
        accessibilityLabel="Paste a link. From Printables, MakerWorld or Thingiverse."
        onPress={() => router.replace("/paste-link")}
        className="min-h-16 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"
      >
        <View className="size-10 items-center justify-center rounded-full bg-accent-soft">
          <SymbolView
            name={{ ios: "link", android: "link" }}
            size={18}
            tintColor={accent}
            accessible={false}
          />
        </View>
        <View className="flex-1 gap-0.5">
          <Typography weight="semibold">Paste a link</Typography>
          <Typography type="body-sm" color="muted">
            From Printables, MakerWorld or Thingiverse
          </Typography>
        </View>
        <SymbolView
          name={{ ios: "chevron.right", android: "chevron_right" }}
          size={13}
          weight="semibold"
          tintColor={muted}
          accessible={false}
        />
      </PressableFeedback>

      <PressableFeedback
        accessibilityRole="button"
        accessibilityHint="Shows how to share a model from another app"
        onPress={() => router.replace("/how-to-share")}
        className="min-h-11 flex-row items-center gap-2 px-1"
      >
        <SymbolView
          name={{ ios: "square.and.arrow.up", android: "share" }}
          size={16}
          tintColor={muted}
          accessible={false}
        />
        <Typography type="body-sm" color="muted" className="flex-1">
          Tip: on a model&apos;s page, tap Share and pick {brand.name}.
        </Typography>
      </PressableFeedback>
    </View>
  );
}
