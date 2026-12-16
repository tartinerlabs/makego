import { ModelTile } from "@mobile/components/model-tile";
import {
  formatMinutes,
  type IdeaCategory,
  ideas,
  models,
} from "@mobile/data/mock";
import { useSaved } from "@mobile/data/store";
import { router, Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Chip,
  PressableFeedback,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";

const categories: ("All" | IdeaCategory)[] = [
  "All",
  ...new Set(ideas.map((idea) => idea.category)),
];

/**
 * Browse ideas: sample models makers recommend printing. Tapping one adds it
 * to Saved, where it can go in the cart like any other model.
 */
export default function BrowseScreen() {
  const saved = useSaved();
  const { toast } = useToast();
  const [accent, success] = useThemeColor(["accent", "success"]);
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [query, setQuery] = useState("");
  const { width } = useWindowDimensions();
  const columns = width >= 1024 ? 4 : width >= 700 ? 3 : 2;

  const shown = ideas
    .filter((idea) => category === "All" || idea.category === category)
    .flatMap((idea) => {
      const model = models.find((m) => m.id === idea.modelId);
      return model?.name.toLowerCase().includes(query.trim().toLowerCase())
        ? [{ ...idea, model }]
        : [];
    });
  const rows: (typeof shown)[] = [];
  for (let i = 0; i < shown.length; i += columns) {
    rows.push(shown.slice(i, i + columns));
  }

  const save = (model: (typeof models)[number]) => {
    if (saved.has(model.id)) {
      toast.show({ label: `${model.name} is already in Saved` });
      return;
    }
    saved.add({ ...model, isNew: true });
    toast.show({ label: `Saved ${model.name}` });
  };

  return (
    <>
      <Stack.Screen options={{ headerLargeTitle: true }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button onPress={() => router.back()}>
          Done
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Stack.SearchBar
        placeholder="Search ideas"
        onChangeText={(event) => setQuery(event.nativeEvent.text)}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        className="bg-background"
        contentContainerClassName="w-full max-w-5xl self-center gap-4 pb-8"
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2 px-4 pt-2"
          accessibilityRole="tablist"
        >
          {categories.map((c) => (
            <PressableFeedback
              key={c}
              accessibilityRole="tab"
              accessibilityState={{ selected: c === category }}
              onPress={() => setCategory(c)}
              className="min-h-11 justify-center"
            >
              <Chip
                size="lg"
                variant={c === category ? "primary" : "secondary"}
                color={c === category ? "accent" : "default"}
              >
                <Chip.Label>{c}</Chip.Label>
              </Chip>
            </PressableFeedback>
          ))}
        </ScrollView>

        <View className="gap-5 px-4">
          {shown.length === 0 ? (
            <Typography.Paragraph color="muted" className="py-8 text-center">
              No ideas match “{query.trim()}”.
            </Typography.Paragraph>
          ) : null}
          {rows.map((row) => (
            <View key={row[0].modelId} className="flex-row gap-3">
              {row.map(({ model, category: c }) => {
                const isSaved = saved.has(model.id);
                return (
                  <PressableFeedback
                    key={model.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${model.name}, ${c}, about ${formatMinutes(model.minutes ?? 0)}`}
                    accessibilityHint={
                      isSaved ? "Already in Saved" : "Adds it to Saved"
                    }
                    onPress={() => save(model)}
                    className="flex-1 gap-2"
                  >
                    <View>
                      <ModelTile
                        image={model.image}
                        hex={model.hex}
                        size="fill"
                      />
                      <View className="absolute top-2 right-2 size-9 items-center justify-center rounded-full bg-surface">
                        <SymbolView
                          name={
                            isSaved
                              ? { ios: "checkmark", android: "check" }
                              : { ios: "plus", android: "add" }
                          }
                          size={15}
                          weight="semibold"
                          tintColor={isSaved ? success : accent}
                          accessible={false}
                        />
                      </View>
                    </View>
                    <View className="gap-0.5 px-0.5">
                      <Typography
                        type="body-sm"
                        weight="semibold"
                        numberOfLines={2}
                      >
                        {model.name}
                      </Typography>
                      <Typography type="body-xs" color="muted">
                        {c}, {formatMinutes(model.minutes ?? 0)}
                      </Typography>
                    </View>
                  </PressableFeedback>
                );
              })}
              {Array.from({ length: columns - row.length }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: identical empty spacers
                <View key={i} className="flex-1" />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </>
  );
}
