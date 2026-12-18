import { Box } from "lucide-react";
import type { SavedModel } from "./customer-store";

/** A model's photo, or its colour with a box icon when it has none. */
export function ModelTile({
  model,
  className = "",
}: {
  model: Pick<SavedModel, "image" | "hex">;
  className?: string;
}) {
  if (model.image) {
    return (
      // biome-ignore lint/performance/noImgElement: remote sample photos, any host
      <img
        src={model.image}
        alt=""
        className={`shrink-0 rounded-xl object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl border border-border text-black/40 ${className}`}
      style={{ backgroundColor: model.hex }}
    >
      <Box className="size-1/3" />
    </span>
  );
}
