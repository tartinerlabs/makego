import brand from "@repo/brand";
import { SymbolView } from "expo-symbols";
import { Typography, useThemeColor } from "heroui-native";
import type { ReactNode } from "react";
import { Platform, View } from "react-native";

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <View className="flex-row items-start gap-3.5">
      <View
        accessible={false}
        className="size-7 items-center justify-center rounded-full bg-accent"
      >
        <Typography
          type="body-sm"
          weight="bold"
          className="text-accent-foreground tabular-nums"
        >
          {n}
        </Typography>
      </View>
      <View className="min-h-7 flex-1 flex-row flex-wrap items-center gap-1.5">
        {children}
      </View>
    </View>
  );
}

/** How to bring a model into the app: share it from the model site's page. */
export function ShareSteps() {
  const foreground = useThemeColor("foreground");

  return (
    <View className="gap-3">
      <Step n={1}>
        <Typography type="body-sm" className="flex-1">
          Open a model on Printables, MakerWorld or Thingiverse.
        </Typography>
      </Step>
      <Step n={2}>
        <Typography type="body-sm">Tap Share</Typography>
        <SymbolView
          name={{ ios: "square.and.arrow.up", android: "share" }}
          size={16}
          tintColor={foreground}
          accessible={false}
        />
      </Step>
      <Step n={3}>
        <Typography type="body-sm" className="flex-1">
          {/* iOS hides new share extensions until they are turned on under More. */}
          {Platform.OS === "ios"
            ? `Choose ${brand.name}. Not there? Tap More and turn it on.`
            : `Choose ${brand.name}.`}
        </Typography>
      </Step>
    </View>
  );
}
