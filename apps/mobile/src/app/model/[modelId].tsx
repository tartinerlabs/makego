import { Button, Host, Icon, Row, Text } from "@expo/ui";
import {
  contentShape,
  controlSize,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { ModelTile } from "@mobile/components/model-tile";
import { formatMinutes } from "@mobile/data/mock";
import { useCart, useSaved } from "@mobile/data/store";
import * as ImagePicker from "expo-image-picker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Typography, useThemeColor, useToast } from "heroui-native";
import { Alert, Linking, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const fullWidth = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [];
const largeButton = Platform.OS === "ios" ? [controlSize("large")] : [];
/** Gives the small text buttons a 44pt tap target. */
const tapTarget =
  Platform.OS === "ios"
    ? [frame({ minHeight: 44 }), contentShape(shapes.rectangle())]
    : [];

/** "makerworld.com" from a model link, for the link-only placeholder. */
function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function ModelDetailScreen() {
  const { modelId } = useLocalSearchParams<{ modelId: string }>();
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  const saved = useSaved();
  const { lines } = useCart();
  const [accent, link, success, warning, muted] = useThemeColor([
    "accent",
    "link",
    "success",
    "warning",
    "muted",
  ]);

  const line = lines.find((l) => l.modelId === modelId);
  const isSaved = saved.has(modelId);
  // A cart line keeps its own copy, so the page still works after Saved drops it.
  const model = saved.get(modelId) ?? line?.model;

  if (!model) {
    return (
      <View className="flex-1 bg-background p-4">
        {saved.isLoaded ? (
          <Typography.Paragraph color="muted">
            This model is no longer in Saved.
          </Typography.Paragraph>
        ) : null}
      </View>
    );
  }

  // Saved from a link: nothing was fetched, so size and fit are unknown.
  const isLinkOnly = Boolean(model.url) && !model.size && !model.fit;

  const openCart = () =>
    router.push({
      pathname: "/add-to-cart/[modelId]",
      params: { modelId: model.id },
    });

  const openSource = () =>
    model.url &&
    Linking.openURL(model.url).catch(() =>
      toast.show({ label: `Couldn't open ${model.source}` }),
    );

  const rename = () =>
    Alert.prompt(
      "Rename model",
      undefined,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Save",
          onPress: (name?: string) => saved.rename(model.id, name ?? ""),
        },
      ],
      "plain-text",
      model.name,
    );

  // No confirm: the toast offers Undo instead, as on the Saved grid.
  const remove = () => {
    const index = saved.models.findIndex((m) => m.id === model.id);
    saved.remove(model.id);
    router.back();
    toast.show({
      label: line
        ? "Removed from Saved. It stays in your cart."
        : "Removed from Saved",
      actionLabel: "Undo",
      // Longer than the 4 s default, so there is time to reach Undo.
      duration: 8000,
      onActionPress: ({ hide }) => {
        saved.restore(model, index);
        hide();
      },
    });
  };

  // Links come without a photo, so the customer can add their own.
  const addPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });
    if (result.canceled) return;
    saved.setImage(model.id, result.assets[0].uri);
  };

  const facts = [
    model.size
      ? {
          label: "Size",
          value: model.size,
          icon: { ios: "ruler", android: "straighten" } as const,
        }
      : null,
    model.minutes != null
      ? {
          label: "Print time",
          value: `About ${formatMinutes(model.minutes)} each`,
          icon: { ios: "clock", android: "schedule" } as const,
        }
      : null,
  ].filter((fact) => fact !== null);

  return (
    <View className="flex-1 bg-background">
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          icon="ellipsis"
          tintColor={link}
          accessibilityLabel="Model actions"
        >
          <Stack.Toolbar.MenuAction icon="cart" onPress={openCart}>
            {line ? "Change in cart" : "Add to cart"}
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            icon="pencil"
            hidden={!isSaved || Platform.OS !== "ios"}
            onPress={rename}
          >
            Rename
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            icon="safari"
            hidden={!model.url}
            onPress={openSource}
          >
            {`Open on ${model.source}`}
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            icon="trash"
            destructive
            hidden={!isSaved}
            onPress={remove}
          >
            Remove from Saved
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="w-full max-w-2xl self-center p-4 gap-5"
      >
        {isLinkOnly && !model.image && model.url ? (
          <View className="aspect-square w-full items-center justify-center gap-3.5 rounded-3xl bg-surface-secondary">
            <View
              accessible={false}
              className="size-[88px] items-center justify-center rounded-3xl border border-border bg-surface"
            >
              <SymbolView
                name={{ ios: "link", android: "link" }}
                size={32}
                tintColor={muted}
                accessible={false}
              />
            </View>
            <Typography type="body-sm" color="muted">
              {hostOf(model.url)}
            </Typography>
            {isSaved ? (
              <Host matchContents seedColor={link}>
                <Button
                  variant="outlined"
                  onPress={() =>
                    addPhoto().catch(() =>
                      toast.show({
                        label: "Couldn’t add the photo. Try again.",
                      }),
                    )
                  }
                >
                  <Row spacing={6} alignment="center">
                    <Icon name="camera" size={15} />
                    <Text>Add a photo</Text>
                  </Row>
                </Button>
              </Host>
            ) : null}
          </View>
        ) : (
          <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
          >
            <ModelTile
              image={model.image}
              hex={model.hex}
              size="fill"
              kind={model.url ? "link" : "file"}
            />
          </View>
        )}

        <View className="items-start gap-1">
          <Typography.Heading type="h3" accessibilityRole="header">
            {model.name}
          </Typography.Heading>
          {model.url ? (
            <Host
              matchContents
              seedColor={link}
              accessible
              accessibilityRole="link"
              accessibilityLabel={`Open ${model.name} on ${model.source}`}
            >
              <Button variant="text" onPress={openSource}>
                <Text textStyle={{ color: link }} modifiers={tapTarget}>
                  {isLinkOnly
                    ? `Open on ${model.source}`
                    : `From ${model.source}`}
                </Text>
              </Button>
            </Host>
          ) : (
            <Typography.Paragraph type="body-sm" color="muted">
              From {model.source}
            </Typography.Paragraph>
          )}
        </View>

        {isLinkOnly ? (
          <Typography.Paragraph type="body-sm" color="muted">
            Links don&apos;t tell us the size. The maker you pick opens the link
            and checks it fits before accepting.
          </Typography.Paragraph>
        ) : facts.length > 0 || model.fit ? (
          <View className="rounded-2xl border border-border bg-surface px-4">
            {facts.map((fact, i) => (
              <View
                key={fact.label}
                className={`min-h-13 flex-row items-center gap-3 py-3 ${model.fit || i < facts.length - 1 ? "border-b border-border" : ""}`}
              >
                <SymbolView
                  name={fact.icon}
                  size={18}
                  tintColor={muted}
                  accessible={false}
                />
                <Typography className="flex-1">{fact.label}</Typography>
                <Typography
                  color="muted"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {fact.value}
                </Typography>
              </View>
            ))}
            {model.fit ? (
              <View className="min-h-13 flex-row items-center gap-3 py-3">
                <SymbolView
                  name={
                    model.fit.ok
                      ? {
                          ios: "checkmark.circle.fill",
                          android: "check_circle",
                        }
                      : {
                          ios: "exclamationmark.triangle.fill",
                          android: "warning",
                        }
                  }
                  size={18}
                  tintColor={model.fit.ok ? success : warning}
                  accessible={false}
                />
                <Typography
                  className={
                    model.fit.ok ? "flex-1 text-success" : "flex-1 text-warning"
                  }
                >
                  {model.fit.message}
                </Typography>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View
        className="w-full border-t border-border bg-background px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <View className="w-full max-w-2xl self-center">
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ width: "100%" }}
          >
            <Button variant="filled" onPress={openCart} modifiers={largeButton}>
              <Text style={{ width: "100%" }} modifiers={fullWidth}>
                {line ? "Update cart" : "Add to cart"}
              </Text>
            </Button>
          </Host>
        </View>
      </View>
    </View>
  );
}
