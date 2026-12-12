import { Button, Host, Text, TextInput } from "@expo/ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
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
  const [
    accent,
    linkColor,
    danger,
    field,
    fieldForeground,
    fieldPlaceholder,
    fieldBorder,
  ] = useThemeColor([
    "accent",
    "link",
    "danger",
    "field",
    "field-foreground",
    "field-placeholder",
    "field-border",
  ]);

  const save = () => {
    const url = link.trim();
    if (!url) {
      setError("Paste a link to a model.");
      return;
    }
    if (!supportedLink.test(url)) {
      setError(
        "We can't read models from this site yet. Download the file and use Upload a file.",
      );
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
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: error ? danger : fieldBorder,
                backgroundColor: field,
              }}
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
          <Button variant="filled" onPress={save} style={{ height: 48 }}>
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
