import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useThemeColor } from "heroui-native";
import { View } from "react-native";

/**
 * Model preview: a mock photo for now, or a colour swatch with a link symbol
 * when there is none (models saved from a link have no photo).
 * Pass `size="fill"` for a square that fills its column (the Saved grid).
 */
export function ModelTile({
  image,
  hex,
  size = 56,
}: {
  image?: string;
  hex: string;
  size?: number | "fill";
}) {
  const muted = useThemeColor("muted");
  const fill = size === "fill";

  return (
    <View
      accessible={false}
      className={`items-center justify-center overflow-hidden border border-border ${fill ? "aspect-square w-full rounded-2xl" : size >= 96 ? "rounded-2xl" : "rounded-xl"}`}
      style={[
        fill ? null : { width: size, height: size },
        // The model's own filament colour (data, not a theme colour).
        { backgroundColor: hex },
      ]}
    >
      {image ? (
        <Image
          source={image}
          accessible={false}
          contentFit="cover"
          transition={150}
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <SymbolView
          name={{ ios: "link", android: "link" }}
          size={fill ? 32 : Math.max(14, Math.round(size * 0.3))}
          tintColor={muted}
          accessible={false}
        />
      )}
    </View>
  );
}
