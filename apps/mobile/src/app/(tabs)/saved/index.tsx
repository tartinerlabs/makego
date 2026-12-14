import { Button, Host, Icon, Row, Text } from "@expo/ui";
import { controlSize, frame } from "@expo/ui/swift-ui/modifiers";
import { AccountToolbar } from "@mobile/components/account-button";
import { ModelTile } from "@mobile/components/model-tile";
import { ShareSteps } from "@mobile/components/share-steps";
import { models } from "@mobile/data/mock";
import { useCart, useSaved } from "@mobile/data/store";
import { router, Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Chip,
  PressableFeedback,
  Typography,
  useThemeColor,
} from "heroui-native";
import { useState } from "react";
import {
  Text as NativeText,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";

export default function SavedScreen() {
  const { lines } = useCart();
  const { models: savedModels, isLoaded } = useSaved();
  const success = useThemeColor("success");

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

  const pasteLink = () => router.push("/paste-link");

  return (
    <>
      <AccountToolbar>
        <Stack.Toolbar.Button
          icon="plus"
          separateBackground
          accessibilityLabel="Add a model by pasting its link"
          onPress={pasteLink}
        />
      </AccountToolbar>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName={`w-full self-center p-4 gap-4 ${savedModels.length > 1 ? "max-w-5xl" : "max-w-2xl"}`}
      >
        {!isLoaded ? null : savedModels.length === 0 ? (
          <SavedEmpty onPasteLink={pasteLink} />
        ) : (
          <View className="gap-5">
            {rows.map((row) => (
              <View key={row[0].id} className="flex-row gap-3">
                {row.map((model) => {
                  const isInCart = inCart.has(model.id);
                  return (
                    <PressableFeedback
                      key={model.id}
                      className="flex-1 gap-2"
                      accessibilityRole="button"
                      accessibilityLabel={`${model.name}. ${model.isNew ? "New. " : ""}${model.fit?.message ?? `From ${model.source}.`}${isInCart ? " In cart." : ""}`}
                      accessibilityHint={
                        isInCart
                          ? "Change its options in your cart"
                          : "Choose material, colour and quantity"
                      }
                      onPress={() =>
                        router.push({
                          pathname: "/add-to-cart/[modelId]",
                          params: { modelId: model.id },
                        })
                      }
                    >
                      <View>
                        <ModelTile
                          image={model.image}
                          hex={model.hex}
                          size="fill"
                        />
                        <View
                          pointerEvents="none"
                          accessible={false}
                          importantForAccessibility="no-hide-descendants"
                          className="absolute inset-x-2 top-2 flex-row justify-between"
                        >
                          {model.isNew ? (
                            <Chip size="sm" variant="primary" color="accent">
                              <Chip.Label>New</Chip.Label>
                            </Chip>
                          ) : (
                            <View />
                          )}
                          {isInCart ? (
                            <Chip size="sm" variant="secondary" color="default">
                              <SymbolView
                                name={{ ios: "checkmark", android: "check" }}
                                size={12}
                                weight="bold"
                                tintColor={success}
                              />
                              <Chip.Label>In cart</Chip.Label>
                            </Chip>
                          ) : null}
                        </View>
                      </View>
                      <View className="gap-0.5 px-0.5">
                        <Typography type="body-sm" weight="semibold">
                          {model.name}
                        </Typography>
                        {model.fit ? (
                          <View className="flex-row items-start gap-1.5">
                            <View
                              className={`mt-1.5 size-2 rounded-full ${model.fit.ok ? "bg-success" : "bg-warning"}`}
                            />
                            <Typography
                              type="body-xs"
                              color={model.fit.ok ? "muted" : undefined}
                              className={
                                model.fit.ok ? "flex-1" : "flex-1 text-warning"
                              }
                            >
                              {model.fit.message}
                            </Typography>
                          </View>
                        ) : (
                          <Typography type="body-xs" color="muted">
                            {model.source}
                          </Typography>
                        )}
                      </View>
                    </PressableFeedback>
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
    </>
  );
}

const fullWidth = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [];
const largeButton = Platform.OS === "ios" ? [controlSize("large")] : [];

/** Nothing saved yet: show what Saved is for and how to fill it. */
function SavedEmpty({ onPasteLink }: { onPasteLink: () => void }) {
  const [accent, link, muted] = useThemeColor(["accent", "link", "muted"]);
  const [first, second] = models;
  const [showSites, setShowSites] = useState(false);

  return (
    <View className="gap-5">
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        className="h-44 flex-row items-center justify-center"
      >
        <View style={{ transform: [{ rotate: "-7deg" }], marginTop: 16 }}>
          <ModelTile image={first.image} hex={first.hex} size={100} />
        </View>
        <View
          style={{
            transform: [{ rotate: "4deg" }],
            marginLeft: -14,
            zIndex: 1,
          }}
        >
          <ModelTile image={second.image} hex={second.hex} size={128} />
        </View>
        <View
          className="size-[100px] items-center justify-center rounded-2xl border-2 border-dashed border-border bg-surface"
          style={{ transform: [{ rotate: "6deg" }], marginLeft: -10 }}
        >
          <SymbolView
            name={{ ios: "square.and.arrow.up", android: "share" }}
            size={26}
            tintColor={muted}
          />
        </View>
      </View>

      <View className="gap-2">
        <Typography.Heading type="h2" accessibilityRole="header">
          Share a model to get it{" "}
          <NativeText className="text-link">printed</NativeText>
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
          <Typography type="body-sm" weight="semibold" className="text-link">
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
            Printables, MakerWorld and Thingiverse.
          </Typography.Paragraph>
        ) : null}
      </View>

      <Host
        matchContents={{ vertical: true }}
        seedColor={accent}
        style={{ width: "100%" }}
      >
        <Button variant="filled" onPress={onPasteLink} modifiers={largeButton}>
          <Row spacing={6} alignment="center" modifiers={fullWidth}>
            <Icon name="link" size={16} />
            <Text>Paste a link</Text>
          </Row>
        </Button>
      </Host>
    </View>
  );
}
