import { ModelTile } from "@mobile/components/model-tile";
import { useSaved } from "@mobile/data/store";
import { router, Stack, useLocalSearchParams } from "expo-router";
import {
  Input,
  Label,
  ListGroup,
  Separator,
  TextField,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";

const MAX_NAME = 80;

/** "cable-clip_v3.stl" -> "Cable clip v3" */
const nameFromFile = (file: string) => {
  const words = file
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return (words.charAt(0).toUpperCase() + words.slice(1)).slice(0, MAX_NAME);
};

/** "2.4 MB" */
const fileSize = (bytes: number) =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1000))} KB`;

/**
 * Names a model picked from Files (the add sheet opens the picker) and saves
 * it. The file stays on this phone until a maker accepts an order with it.
 */
export default function UploadModelScreen() {
  const { file = "", bytes = "0" } = useLocalSearchParams<{
    file?: string;
    bytes?: string;
  }>();
  const saved = useSaved();
  const { toast } = useToast();
  const linkColor = useThemeColor("link");
  const [name, setName] = useState(() => nameFromFile(file));
  const canSave = name.trim().length > 0;

  const save = () => {
    if (!canSave) return;
    saved.add({
      id: `file-${Date.now()}`,
      name: name.trim().slice(0, MAX_NAME),
      source: file,
      hex: "#e7e5e4",
      isNew: true,
    });
    router.back();
    toast.show({ label: `Saved ${name.trim()}` });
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
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          tintColor={linkColor}
          disabled={!canSave}
          onPress={save}
        >
          Save
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        className="bg-background"
        contentContainerClassName="w-full max-w-2xl self-center p-4 gap-6"
      >
        <View className="w-40 self-center">
          <ModelTile hex="#e7e5e4" size="fill" kind="file" />
        </View>

        <TextField isRequired>
          <Label>Name</Label>
          <Input
            value={name}
            onChangeText={setName}
            maxLength={MAX_NAME}
            returnKeyType="done"
            onSubmitEditing={save}
          />
        </TextField>

        <ListGroup accessibilityLabel="Your file">
          <ListGroup.Item>
            <ListGroup.ItemContent>
              <ListGroup.ItemDescription>
                From your file
              </ListGroup.ItemDescription>
              <ListGroup.ItemTitle numberOfLines={1}>
                {file}
              </ListGroup.ItemTitle>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix>
              <Typography color="muted" className="tabular-nums">
                {fileSize(Number(bytes))}
              </Typography>
            </ListGroup.ItemSuffix>
          </ListGroup.Item>
          <Separator className="mx-4" />
          <ListGroup.Item>
            <ListGroup.ItemContent>
              <ListGroup.ItemDescription>
                Size and fit
              </ListGroup.ItemDescription>
              <ListGroup.ItemTitle>The maker checks them</ListGroup.ItemTitle>
            </ListGroup.ItemContent>
          </ListGroup.Item>
        </ListGroup>

        <Typography type="body-sm" color="muted" className="px-1">
          Only the maker who accepts your order can download this file.
        </Typography>
      </ScrollView>
    </View>
  );
}
