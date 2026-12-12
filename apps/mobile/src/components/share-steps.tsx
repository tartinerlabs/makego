import { SymbolView } from "expo-symbols";
import { Typography, useThemeColor } from "heroui-native";
import type { ReactNode } from "react";
import { View } from "react-native";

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

/** How to bring a model into MakeGo: copy its link, then paste it in Saved. */
export function ShareSteps() {
  const foreground = useThemeColor("foreground");

  return (
    <View className="gap-3.5">
      <Step n={1}>
        <Typography className="flex-1">
          Open a model on Printables, MakerWorld or Thingiverse.
        </Typography>
      </Step>
      <Step n={2}>
        <Typography>Tap Share</Typography>
        <SymbolView
          name={{ ios: "square.and.arrow.up", android: "share" }}
          size={16}
          tintColor={foreground}
          accessible={false}
        />
        <Typography>then Copy Link.</Typography>
      </Step>
      <Step n={3}>
        <Typography>In Saved, tap</Typography>
        <SymbolView
          name={{ ios: "plus", android: "add" }}
          size={16}
          tintColor={foreground}
          accessible={false}
        />
        <Typography>and paste it.</Typography>
      </Step>
    </View>
  );
}
