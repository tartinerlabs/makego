import { Button, Host, Text } from "@expo/ui";
import {
  contentShape,
  controlSize,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { ratingTags } from "@mobile/data/mock";
import { useOrders } from "@mobile/data/store";
import type { RatingTag } from "@mobile/data/types";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Label,
  PressableFeedback,
  TagGroup,
  TextArea,
  TextField,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState, useTransition } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const STARS = [1, 2, 3, 4, 5];
const COMMENT_MAX = 500;

const large = Platform.OS === "ios" ? [controlSize("large")] : [];
const fullWidth = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [];

/** Rates the maker of a collected order: stars, quick tags and a comment. */
export default function RateScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { orders, rate } = useOrders();
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  const [accent, muted, link] = useThemeColor(["accent", "muted", "link"]);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<Set<RatingTag>>(new Set());
  const [comment, setComment] = useState("");
  const [isPending, startTransition] = useTransition();
  // Keeps the form up while the sheet closes, after the order shows as rated
  const [sent, setSent] = useState(false);
  const order = orders.find((o) => o.id === orderId);
  const ownerFirstName = order?.owner?.name.replace(/\s+\S\.$/, "") ?? "";
  const canRate = sent || (order?.status === "collected" && !order.rating);

  const send = () =>
    startTransition(async () => {
      if (!order || stars === 0) return;
      try {
        setSent(true);
        await rate(order.id, {
          stars,
          tags: [...tags],
          comment: comment.trim() || undefined,
        });
        router.back();
        toast.show({ label: `Thanks for rating ${ownerFirstName}` });
      } catch (error) {
        setSent(false);
        toast.show({
          label:
            error instanceof Error && error.message
              ? error.message
              : "Couldn’t send your rating. Try again.",
        });
      }
    });

  const notNow = (
    <View className="items-center">
      <Host matchContents seedColor={link}>
        <Button variant="text" onPress={() => router.back()}>
          <Text
            textStyle={{ color: link, fontWeight: "600" }}
            modifiers={
              Platform.OS === "ios"
                ? [
                    frame({ minHeight: 44, minWidth: 88 }),
                    contentShape(shapes.rectangle()),
                  ]
                : []
            }
          >
            {canRate ? "Not now" : "Close"}
          </Text>
        </Button>
      </Host>
    </View>
  );

  if (!order || !canRate) {
    return (
      <View
        className="gap-4 bg-background px-4 pt-6"
        style={{ paddingBottom: insets.bottom + 8 }}
      >
        <View className="gap-2 px-2">
          <Typography.Heading type="h3" accessibilityRole="header">
            {order?.rating ? "Already rated" : "Can’t rate this order"}
          </Typography.Heading>
          <Typography color="muted">
            {order?.rating
              ? `You rated ${ownerFirstName} ${order.rating.stars} out of 5. Thank you.`
              : "You can rate your maker once you’ve collected your prints."}
          </Typography>
        </View>
        {notNow}
      </View>
    );
  }

  return (
    <View
      className="gap-5 bg-background px-4 pt-6"
      style={{ paddingBottom: insets.bottom + 8 }}
    >
      <View className="gap-1 px-2">
        <Typography type="body-sm" color="muted">
          Collected from {ownerFirstName}
        </Typography>
        <Typography.Heading type="h3" accessibilityRole="header">
          {order.title}
        </Typography.Heading>
      </View>

      <View className="gap-3 px-2">
        <Typography weight="semibold">How did it go?</Typography>
        <View
          className="flex-row gap-2"
          accessibilityRole="radiogroup"
          accessibilityLabel="Stars"
        >
          {STARS.map((value) => {
            const filled = value <= stars;
            return (
              <PressableFeedback
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={`${value} ${value === 1 ? "star" : "stars"}`}
                accessibilityState={{ checked: value === stars }}
                hitSlop={4}
                onPress={() => setStars(value)}
              >
                <SymbolView
                  name={
                    filled
                      ? { ios: "star.fill", android: "star" }
                      : { ios: "star", android: "star_border" }
                  }
                  size={36}
                  tintColor={filled ? accent : muted}
                />
              </PressableFeedback>
            );
          })}
        </View>
      </View>

      <TagGroup
        className="px-2"
        selectionMode="multiple"
        selectedKeys={tags}
        onSelectionChange={(keys) => setTags(new Set(keys) as Set<RatingTag>)}
      >
        <TagGroup.List>
          {ratingTags.map((tag) => (
            <TagGroup.Item key={tag.id} id={tag.id}>
              {tag.label}
            </TagGroup.Item>
          ))}
        </TagGroup.List>
      </TagGroup>

      <TextField className="px-2">
        <Label>Anything else? (optional)</Label>
        <TextArea
          value={comment}
          onChangeText={setComment}
          maxLength={COMMENT_MAX}
          placeholder={`What went well with ${ownerFirstName}?`}
        />
      </TextField>

      <View className="gap-2">
        <Typography type="body-sm" color="muted" className="px-2">
          Only the Tinkroo team sees this.
        </Typography>
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="filled"
            disabled={stars === 0 || isPending}
            onPress={send}
            modifiers={large}
          >
            <Text style={{ width: "100%" }} modifiers={fullWidth}>
              {isPending ? "Sending…" : "Send"}
            </Text>
          </Button>
        </Host>
        {notNow}
      </View>
    </View>
  );
}
