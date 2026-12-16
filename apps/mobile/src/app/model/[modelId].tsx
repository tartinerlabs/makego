import { Button, Host, Text } from "@expo/ui";
import {
  contentShape,
  controlSize,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { ModelTile } from "@mobile/components/model-tile";
import { formatMinutes } from "@mobile/data/mock";
import { useCart, useSaved } from "@mobile/data/store";
import brand from "@repo/brand";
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
  const [accent, link, success, warning] = useThemeColor([
    "accent",
    "link",
    "success",
    "warning",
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

  const remove = () =>
    Alert.alert(
      "Remove from Saved?",
      line
        ? "It stays in your cart."
        : `You can share it to ${brand.name} again any time.`,
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            saved.remove(model.id);
            router.back();
          },
        },
      ],
    );

  const facts = [
    model.size ? { label: "Size", value: model.size } : null,
    model.minutes != null
      ? {
          label: "Print time",
          value: `About ${formatMinutes(model.minutes)} each`,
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
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <ModelTile image={model.image} hex={model.hex} size="fill" />
          {isLinkOnly && model.url ? (
            <View className="absolute inset-x-0 bottom-4 items-center">
              <Typography type="body-sm" color="muted">
                {hostOf(model.url)}
              </Typography>
            </View>
          ) : null}
        </View>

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
                className={`min-h-12 flex-row items-center justify-between gap-3 py-3 ${model.fit || i < facts.length - 1 ? "border-b border-border" : ""}`}
              >
                <Typography color="muted">{fact.label}</Typography>
                <Typography style={{ fontVariant: ["tabular-nums"] }}>
                  {fact.value}
                </Typography>
              </View>
            ))}
            {model.fit ? (
              <View className="min-h-12 flex-row items-center gap-2 py-3">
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
                  className={model.fit.ok ? "flex-1" : "flex-1 text-warning"}
                >
                  {model.fit.message}
                </Typography>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View
        className="w-full max-w-2xl self-center bg-background px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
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
  );
}
