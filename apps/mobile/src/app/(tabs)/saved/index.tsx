import { AccountToolbar } from "@mobile/components/account-button";
import { ModelTile } from "@mobile/components/model-tile";
import { ShareSteps } from "@mobile/components/share-steps";
import { models } from "@mobile/data/mock";
import { useCart, useSaved } from "@mobile/data/store";
import type { SavedModel } from "@mobile/data/types";
import * as DocumentPicker from "expo-document-picker";
import { Link, router, Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  PressableFeedback,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";

export default function SavedScreen() {
  const { lines } = useCart();
  const saved = useSaved();
  const { models: savedModels, isLoaded } = saved;
  const { toast } = useToast();

  const inCart = new Set(lines.map((line) => line.modelId));

  // Two photos per row on phones, more on wider windows (iPad, which can also
  // be resized). A single model fills the width as the hero.
  const { width } = useWindowDimensions();
  const columns = width >= 1024 ? 4 : width >= 700 ? 3 : 2;
  const isHero = savedModels.length === 1;
  const rows: (typeof savedModels)[] = [];
  for (let i = 0; i < savedModels.length; i += columns) {
    rows.push(savedModels.slice(i, i + columns));
  }

  const addModel = () => router.push("/add-model");

  const openCart = (model: SavedModel) =>
    router.push({
      pathname: "/add-to-cart/[modelId]",
      params: { modelId: model.id },
    });

  const openSource = (model: SavedModel) =>
    model.url &&
    Linking.openURL(model.url).catch(() =>
      toast.show({ label: `Couldn't open ${model.source}` }),
    );

  const rename = (model: SavedModel) =>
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

  // The cart line keeps its own copy of the model, so it stays. No confirm:
  // the toast offers Undo instead.
  const remove = (model: SavedModel) => {
    const index = savedModels.findIndex((m) => m.id === model.id);
    saved.remove(model.id);
    toast.show({
      label: inCart.has(model.id)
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

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName={`w-full self-center p-4 gap-4 ${savedModels.length > 1 ? "max-w-5xl" : "max-w-2xl"}`}
      >
        {!isLoaded ? null : savedModels.length === 0 ? (
          <SavedEmpty />
        ) : (
          <View className="gap-5">
            {rows.map((row) => (
              <View key={row[0].id} className="flex-row gap-3">
                {row.map((model) => {
                  const isInCart = inCart.has(model.id);
                  return (
                    <Link
                      key={model.id}
                      href={{
                        pathname: "/model/[modelId]",
                        params: { modelId: model.id },
                      }}
                      asChild
                    >
                      <Link.Trigger>
                        <PressableFeedback
                          className="flex-1 gap-2 rounded-2xl"
                          accessibilityRole="button"
                          accessibilityLabel={`${model.name}. ${isInCart ? "In cart." : (model.fit?.message ?? `From ${model.source}.`)}`}
                          accessibilityHint="Shows the model's details. Touch and hold for more actions."
                        >
                          <ModelTile
                            image={model.image}
                            hex={model.hex}
                            size="fill"
                            kind={model.url ? "link" : "file"}
                          />
                          <View className="gap-0.5 px-0.5">
                            <Typography type="body-sm" weight="semibold">
                              {model.name}
                            </Typography>
                            <Typography type="body-xs" color="muted">
                              {isInCart
                                ? "In cart"
                                : (model.fit?.message ?? model.source)}
                            </Typography>
                          </View>
                        </PressableFeedback>
                      </Link.Trigger>
                      <Link.Menu>
                        <Link.MenuAction
                          icon="cart"
                          onPress={() => openCart(model)}
                        >
                          {isInCart ? "Change in cart" : "Add to cart"}
                        </Link.MenuAction>
                        <Link.MenuAction
                          icon="pencil"
                          onPress={() => rename(model)}
                        >
                          Rename
                        </Link.MenuAction>
                        <Link.MenuAction
                          icon="safari"
                          hidden={!model.url}
                          onPress={() => openSource(model)}
                        >
                          {`Open on ${model.source}`}
                        </Link.MenuAction>
                        <Link.MenuAction
                          icon="trash"
                          destructive
                          onPress={() => remove(model)}
                        >
                          Remove from Saved
                        </Link.MenuAction>
                      </Link.Menu>
                    </Link>
                  );
                })}
                {/* Keep a short last row's photos the same size. */}
                {isHero
                  ? null
                  : Array.from({ length: columns - row.length }, (_, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: identical empty spacers
                      <View key={i} className="flex-1" />
                    ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* After the scroll view, so iOS still finds it first to inset it
          above the tab bar. */}
      <AccountToolbar>
        <Stack.Toolbar.Button
          icon="plus"
          separateBackground
          accessibilityLabel="Add a model"
          onPress={addModel}
        />
      </AccountToolbar>
    </>
  );
}

/** Model files a maker can slice. */
const MODEL_FILE = /\.(stl|3mf|obj)$/i;

/** Nothing saved yet: show what Saved is for and how to fill it. */
function SavedEmpty() {
  const [link, muted, foreground] = useThemeColor([
    "link",
    "muted",
    "foreground",
  ]);
  const { toast } = useToast();
  const [first, second] = models;
  const [showSites, setShowSites] = useState(false);

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });
    const file = result.canceled ? undefined : result.assets[0];
    if (!file) return;
    if (!MODEL_FILE.test(file.name)) {
      toast.show({ label: "Pick an STL, 3MF or OBJ file." });
      return;
    }
    router.push({
      pathname: "/upload-model",
      params: { file: file.name, bytes: String(file.size ?? 0) },
    });
  };

  return (
    <View className="gap-4">
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        className="h-40 flex-row items-center justify-center"
      >
        <View
          style={{
            transform: [{ rotate: "-9deg" }],
            marginTop: 24,
            opacity: 0.55,
          }}
        >
          <ModelTile image={first.image} hex={first.hex} size={100} />
        </View>
        <View
          style={{
            transform: [{ rotate: "3deg" }],
            marginLeft: -6,
            zIndex: 1,
          }}
        >
          <ModelTile image={second.image} hex={second.hex} size={128} />
        </View>
        <View
          className="size-[100px] items-center justify-center rounded-2xl border-2 border-dashed border-border bg-surface-secondary"
          style={{ transform: [{ rotate: "8deg" }], marginLeft: -4 }}
        >
          <SymbolView
            name={{ ios: "square.and.arrow.up", android: "share" }}
            size={26}
            tintColor={muted}
          />
        </View>
      </View>

      <View className="gap-1">
        <Typography.Heading type="h2" accessibilityRole="header">
          Share a model to get it printed
        </Typography.Heading>
        <Typography.Paragraph type="body-sm" color="muted">
          It lands here. You don&apos;t need an account to save models.
        </Typography.Paragraph>
      </View>

      <ShareSteps />

      <View className="items-start">
        <PressableFeedback
          accessibilityRole="button"
          accessibilityState={{ expanded: showSites }}
          onPress={() => setShowSites((shown) => !shown)}
          className="min-h-11 flex-row items-center gap-1.5"
        >
          <Typography type="body-sm" weight="medium" className="text-link">
            Which sites work?
          </Typography>
          <SymbolView
            name={
              showSites
                ? { ios: "chevron.up", android: "expand_less" }
                : { ios: "chevron.down", android: "expand_more" }
            }
            size={12}
            weight="semibold"
            tintColor={link}
            accessible={false}
          />
        </PressableFeedback>
        {showSites ? (
          <Typography.Paragraph type="body-sm" color="muted">
            Printables, MakerWorld and Thingiverse. For other sites, download
            the file and use Upload a file.
          </Typography.Paragraph>
        ) : null}
      </View>

      <View className="gap-1">
        <View className="flex-row gap-2.5">
          <PressableFeedback
            accessibilityRole="button"
            onPress={() => router.push("/paste-link")}
            className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full border border-border bg-surface"
          >
            <SymbolView
              name={{ ios: "link", android: "link" }}
              size={16}
              tintColor={foreground}
              accessible={false}
            />
            <Typography type="body-sm" weight="semibold">
              Paste a link
            </Typography>
          </PressableFeedback>
          <PressableFeedback
            accessibilityRole="button"
            accessibilityHint="STL, 3MF or OBJ"
            onPress={() =>
              pickFile().catch(() =>
                toast.show({ label: "Couldn’t open Files. Try again." }),
              )
            }
            className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full border border-border bg-surface"
          >
            <SymbolView
              name={{ ios: "doc.badge.plus", android: "upload_file" }}
              size={16}
              tintColor={foreground}
              accessible={false}
            />
            <Typography type="body-sm" weight="semibold">
              Upload a file
            </Typography>
          </PressableFeedback>
        </View>
        <View className="flex-row" accessible={false}>
          <View className="flex-1" />
          <Typography
            type="body-xs"
            color="muted"
            className="flex-1 text-center"
          >
            STL, 3MF or OBJ
          </Typography>
        </View>
      </View>
    </View>
  );
}
