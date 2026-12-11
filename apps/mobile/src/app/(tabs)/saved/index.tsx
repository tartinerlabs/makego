import { Button, Host } from "@expo/ui";
import { router, Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Chip,
  PressableFeedback,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { EmptyState } from "heroui-native-pro";
import { ScrollView, View } from "react-native";

import { AccountButton } from "@/components/account-button";
import { ModelTile } from "@/components/model-tile";
import { savedModels } from "@/data/mock";
import { useCart } from "@/data/store";

export default function SavedScreen() {
  const { lines } = useCart();
  const { toast } = useToast();
  const [accent, link, mutedColor, success] = useThemeColor([
    "accent",
    "link",
    "muted",
    "success",
  ]);

  const inCart = new Set(lines.map((line) => line.modelId));

  // Two photos per row; an odd last row keeps its tile at half width.
  const rows: (typeof savedModels)[] = [];
  for (let i = 0; i < savedModels.length; i += 2) {
    rows.push(savedModels.slice(i, i + 2));
  }

  const pasteLink = () => router.push("/shared");
  const uploadFile = () =>
    toast.show({ label: "Uploading files is coming soon" });

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          icon="plus"
          tintColor={link}
          accessibilityLabel="Add a model by link or file"
        >
          <Stack.Toolbar.MenuAction icon="link" onPress={pasteLink}>
            Paste link
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction icon="doc" onPress={uploadFile}>
            Upload file
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.View>
          <AccountButton />
        </Stack.Toolbar.View>
      </Stack.Toolbar>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="p-4 gap-4"
      >
        {savedModels.length === 0 ? (
          <EmptyState>
            <EmptyState.Header>
              <EmptyState.Media variant="icon">
                <SymbolView
                  name="bookmark"
                  size={24}
                  tintColor={mutedColor}
                />
              </EmptyState.Media>
              <EmptyState.Title>Nothing saved yet</EmptyState.Title>
              <EmptyState.Description>
                Models you share from Printables, MakerWorld or Thingiverse
                (Share &gt; MakeGo) or upload show up here.
              </EmptyState.Description>
            </EmptyState.Header>
            <EmptyState.Content>
              <Host matchContents seedColor={accent}>
                <Button
                  variant="filled"
                  label="Paste link"
                  onPress={pasteLink}
                />
              </Host>
            </EmptyState.Content>
          </EmptyState>
        ) : (
          <>
            <Typography.Paragraph type="body-sm" color="muted">
              Models you shared from Printables, MakerWorld or Thingiverse.
            </Typography.Paragraph>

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
                        accessibilityLabel={`${model.name}. ${model.isNew ? "New. " : ""}${model.fit.message}${isInCart ? " In cart." : ""}`}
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
                              <Chip
                                size="sm"
                                variant="secondary"
                                color="default"
                              >
                                <SymbolView
                                  name="checkmark"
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
                        </View>
                      </PressableFeedback>
                    );
                  })}
                  {row.length === 1 ? <View className="flex-1" /> : null}
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}
