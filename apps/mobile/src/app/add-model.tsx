import brand from "@repo/brand";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  PressableFeedback,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Model files a maker can slice. */
const MODEL_FILE = /\.(stl|3mf|obj)$/i;

function Option({
  icon,
  title,
  description,
  onPress,
}: {
  icon: ComponentProps<typeof SymbolView>["name"];
  title: string;
  description: string;
  onPress: () => void;
}) {
  const [accent, muted] = useThemeColor(["accent", "muted"]);
  return (
    <PressableFeedback
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}.`}
      onPress={onPress}
      className="min-h-16 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"
    >
      <View className="size-10 items-center justify-center rounded-full bg-accent-soft">
        <SymbolView
          name={icon}
          size={18}
          tintColor={accent}
          accessible={false}
        />
      </View>
      <View className="flex-1 gap-0.5">
        <Typography weight="semibold">{title}</Typography>
        <Typography type="body-sm" color="muted">
          {description}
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
  );
}

/** The three ways in: paste a link, upload a file, browse ideas. */
export default function AddModelScreen() {
  const insets = useSafeAreaInsets();
  const muted = useThemeColor("muted");
  const { toast } = useToast();

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });
    const file = result.canceled ? undefined : result.assets[0];
    if (!file) return;
    if (!MODEL_FILE.test(file.name)) {
      toast.show({ label: "Pick an STL, 3MF or OBJ file." });
      return;
    }
    router.replace({
      pathname: "/upload-model",
      params: { file: file.name, bytes: String(file.size ?? 0) },
    });
  };

  return (
    <View
      className="gap-3 bg-background px-4 pt-8"
      style={{ paddingBottom: insets.bottom + 12 }}
    >
      <Typography.Heading type="h3" accessibilityRole="header" className="mb-1">
        Add a model
      </Typography.Heading>

      <Option
        icon={{ ios: "link", android: "link" }}
        title="Paste a link"
        description="From Printables, MakerWorld or Thingiverse"
        onPress={() => router.replace("/paste-link")}
      />
      <Option
        icon={{ ios: "doc.badge.plus", android: "upload_file" }}
        title="Upload a file"
        description="STL, 3MF or OBJ from Files"
        onPress={() =>
          pickFile().catch(() =>
            toast.show({ label: "Couldn’t open Files. Try again." }),
          )
        }
      />
      <Option
        icon={{ ios: "sparkles", android: "lightbulb" }}
        title="Browse ideas"
        description="Models makers recommend printing"
        onPress={() => router.replace("/browse")}
      />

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
