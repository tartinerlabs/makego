import { Button, Host, Text, TextInput } from "@expo/ui";
import {
  controlSize,
  frame,
  textFieldStyle,
} from "@expo/ui/swift-ui/modifiers";
import { savedModels } from "@mobile/data/mock";
import { useSaved } from "@mobile/data/store";
import { router, Stack } from "expo-router";
import { Typography, useThemeColor } from "heroui-native";
import { useState } from "react";
import { Platform, ScrollView, View } from "react-native";

// Model sites we can read models from (with or without www.).
const supportedLink =
  /^(?:https?:\/\/)?(?:www\.)?(?:printables\.com|makerworld\.com|thingiverse\.com)(?:[/?#:]|$)/i;

export default function PasteLinkScreen() {
  const saved = useSaved();
  const [link, setLink] = useState("");
  const [error, setError] = useState<string>();
  const [accent, linkColor, fieldForeground, fieldPlaceholder] = useThemeColor([
    "accent",
    "link",
    "field-foreground",
    "field-placeholder",
  ]);

  const save = () => {
    const url = link.trim();
    if (!url) {
      setError("Paste a link to a model.");
      return;
    }
    if (!supportedLink.test(url)) {
      setError("Use a link from Printables, MakerWorld or Thingiverse.");
      return;
    }
    // There is no import API yet: save the next mock model instead.
    const model = savedModels.find((m) => !saved.has(m.id));
    if (!model) {
      setError("It's already in Saved.");
      return;
    }
    saved.add(model.id);
    router.replace({ pathname: "/shared", params: { modelId: model.id } });
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          tintColor={linkColor}
          onPress={() => router.back()}
        >
          Cancel
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        className="bg-background"
        contentContainerClassName="p-4 gap-4"
      >
        <View className="gap-2">
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
          >
            <TextInput
              autoFocus
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              placeholder="https://www.printables.com/model/…"
              accessibilityLabel="Link to a model"
              onChangeText={(text) => {
                setLink(text);
                setError(undefined);
              }}
              onSubmitEditing={save}
              placeholderTextColor={fieldPlaceholder}
              selectionColor={accent}
              cursorColor={accent}
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [textFieldStyle("roundedBorder")] : []
              }
              textStyle={{ color: fieldForeground }}
            />
          </Host>
          {error ? (
            <Typography.Paragraph
              type="body-sm"
              className="text-danger"
              accessibilityLiveRegion="polite"
            >
              {error}
            </Typography.Paragraph>
          ) : null}
        </View>

        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="filled"
            onPress={save}
            modifiers={Platform.OS === "ios" ? [controlSize("large")] : []}
          >
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              Save model
            </Text>
          </Button>
        </Host>
      </ScrollView>
    </View>
  );
}
