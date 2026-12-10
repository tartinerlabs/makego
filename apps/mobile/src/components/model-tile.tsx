import { View } from "react-native";

/** Colour swatch standing in for the model preview until STL thumbnails exist. */
export function ModelTile({ hex, size = 56 }: { hex: string; size?: number }) {
  return (
    <View
      accessible={false}
      className="rounded-xl border border-border"
      style={{ width: size, height: size, backgroundColor: hex }}
    />
  );
}
