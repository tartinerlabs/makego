import {
  Button,
  Host,
  Picker,
  Text,
  TextInput,
  useNativeState,
} from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { router, useLocalSearchParams } from "expo-router";
import { RadioGroup, Typography, useThemeColor } from "heroui-native";
import { NumberStepper } from "heroui-native-pro";
import { useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ModelTile } from "@/components/model-tile";
import {
  colours,
  formatMinutes,
  materials,
  savedModels,
  stock,
} from "@/data/mock";
import { useCart } from "@/data/store";
import type { Material } from "@/data/types";

export default function AddToCartScreen() {
  const { modelId } = useLocalSearchParams<{ modelId: string }>();
  const insets = useSafeAreaInsets();
  const { lines, upsert } = useCart();

  const model = savedModels.find((m) => m.id === modelId);
  const existing = lines.find((l) => l.modelId === modelId);

  const [material, setMaterial] = useState<Material>(
    existing?.material ?? "PLA",
  );
  const [colourId, setColourId] = useState(
    existing?.colourId ??
      colours.find((c) => c.hex === model?.hex)?.id ??
      colours[0].id,
  );
  const [qty, setQty] = useState(existing?.qty ?? 1);
  const note = useNativeState(existing?.note ?? "");
  const [accent, field, fieldForeground, fieldPlaceholder, fieldBorder] =
    useThemeColor([
      "accent",
      "field",
      "field-foreground",
      "field-placeholder",
      "field-border",
    ]);

  if (!model) {
    return (
      <View className="flex-1 bg-background p-4">
        <Typography.Paragraph color="muted">
          This model is no longer in Saved.
        </Typography.Paragraph>
      </View>
    );
  }

  const colour = colours.find((c) => c.id === colourId) ?? colours[0];
  const ownersInStock = stock[colour.id]?.[material] ?? 0;
  const materialHint = materials.find((m) => m.id === material)?.hint;

  const addToCart = () => {
    upsert({
      modelId: model.id,
      material,
      colourId,
      qty,
      note: note.get().trim() || undefined,
    });
    router.back();
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="p-4 gap-6"
      >
        <View className="flex-row items-center gap-3">
          <ModelTile hex={colour.hex} size={64} />
          <View className="flex-1 gap-0.5">
            <Typography.Heading type="h3">{model.name}</Typography.Heading>
            <Typography.Paragraph type="body-sm" color="muted">
              <Typography type="body-sm" color="muted" className="font-mono">
                {model.parts}
              </Typography>{" "}
              {model.parts === 1 ? "part" : "parts"} ·{" "}
              <Typography type="body-sm" color="muted" className="font-mono">
                {model.size}
              </Typography>
            </Typography.Paragraph>
          </View>
        </View>

        <View className="items-start gap-2">
          <Typography weight="semibold">Material</Typography>
          <Host matchContents seedColor={accent}>
            <Picker
              selectedValue={material}
              onValueChange={setMaterial}
              appearance="menu"
              accessibilityLabel="Material"
            >
              {materials.map((m) => (
                <Picker.Item key={m.id} label={m.label} value={m.id} />
              ))}
            </Picker>
          </Host>
          <Typography.Paragraph type="body-sm" color="muted">
            {materialHint}
          </Typography.Paragraph>
        </View>

        <View className="gap-2">
          <Typography weight="semibold">
            Colour <Typography color="muted">· {colour.name}</Typography>
          </Typography>
          <RadioGroup
            className="flex-row flex-wrap gap-3"
            value={colourId}
            onValueChange={setColourId}
          >
            {colours.map((c) => (
              <RadioGroup.Item
                key={c.id}
                value={c.id}
                accessibilityLabel={c.name}
              >
                {({ isSelected }) => (
                  <View className="items-center gap-1">
                    <View
                      className={`size-12 items-center justify-center rounded-full border-2 bg-surface ${isSelected ? "border-accent" : "border-border"}`}
                    >
                      <View
                        className="size-8 rounded-full border border-border"
                        style={{ backgroundColor: c.hex }}
                      />
                    </View>
                    <Typography
                      type="body-xs"
                      color={isSelected ? "default" : "muted"}
                    >
                      {c.name}
                    </Typography>
                  </View>
                )}
              </RadioGroup.Item>
            ))}
          </RadioGroup>
          <Typography.Paragraph type="body-sm" className="text-success">
            <Typography type="body-sm" className="font-mono text-success">
              {ownersInStock}
            </Typography>{" "}
            {ownersInStock === 1 ? "owner" : "owners"} near you stock {material}{" "}
            {colour.name}
          </Typography.Paragraph>
        </View>

        <View className="items-start gap-2">
          <Typography weight="semibold">Quantity</Typography>
          <NumberStepper
            value={qty}
            onValueChange={setQty}
            minValue={1}
            maxValue={20}
          >
            <NumberStepper.DecrementButton accessibilityLabel="One fewer" />
            <NumberStepper.Value className="font-mono" />
            <NumberStepper.IncrementButton accessibilityLabel="One more" />
          </NumberStepper>
          {model.parts > 1 && (
            <Typography.Paragraph type="body-sm" color="muted">
              Each set is all{" "}
              <Typography type="body-sm" color="muted" className="font-mono">
                {model.parts}
              </Typography>{" "}
              parts.
            </Typography.Paragraph>
          )}
        </View>

        <View className="gap-2">
          <Typography weight="semibold">
            Note for the owner · optional
          </Typography>
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
          >
            <TextInput
              value={note}
              multiline
              numberOfLines={3}
              placeholder="For example: matte finish if you have it"
              accessibilityLabel="Note for the owner"
              placeholderTextColor={fieldPlaceholder}
              selectionColor={accent}
              cursorColor={accent}
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: fieldBorder,
                backgroundColor: field,
              }}
              textStyle={{ color: fieldForeground }}
            />
          </Host>
        </View>
      </ScrollView>

      <View
        className="gap-2 border-t border-border bg-surface px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <View className="flex-row justify-between">
          <Typography type="body-sm" color="muted" className="font-mono">
            About {model.grams * qty} g
          </Typography>
          <Typography type="body-sm" color="muted" className="font-mono">
            About {formatMinutes(model.minutes * qty)} printing
          </Typography>
        </View>
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button variant="filled" onPress={addToCart} style={{ height: 48 }}>
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              {existing ? "Update cart" : "Add to cart"}
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
