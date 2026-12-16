import { Button, Host, Text } from "@expo/ui";
import { controlSize, frame } from "@expo/ui/swift-ui/modifiers";
import { useOrders } from "@mobile/data/store";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  PressableFeedback,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Method = "apple_pay" | "google_pay" | "card";

const large = Platform.OS === "ios" ? [controlSize("large")] : [];
const fullWidth = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [];

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * Pays an accepted order with the phone's wallet (Apple Pay on iOS, Google Pay
 * on Android) or a card. Mock: nothing is charged, the order is marked paid.
 */
export default function PayScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { orders, pay } = useOrders();
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  // The wallet button is black on light and white on dark, as Apple and Google ask.
  const [accent, walletText, foreground, muted] = useThemeColor([
    "accent",
    "background",
    "foreground",
    "muted",
  ]);
  const [paying, setPaying] = useState<Method>();
  const order = orders.find((o) => o.id === orderId);
  const wallet: Method = Platform.OS === "ios" ? "apple_pay" : "google_pay";

  if (!order?.awaitingPayment || !order.total) {
    return (
      <View
        className="gap-2 bg-background px-6 pt-6"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Typography.Heading type="h3" accessibilityRole="header">
          {order?.payment ? "Already paid" : "Nothing to pay"}
        </Typography.Heading>
        <Typography color="muted">
          {order?.payment
            ? `You paid ${order.payment.total} with ${order.payment.method}.`
            : "This order isn’t waiting for payment."}
        </Typography>
      </View>
    );
  }

  const ownerFirstName = order.owner?.name.replace(/\s+\S\.$/, "") ?? "";
  const pieces = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const detail = [
    plural(order.lines.length, "model"),
    plural(pieces, "piece"),
    order.readyBy ? `ready ${order.readyBy}` : undefined,
  ]
    .filter(Boolean)
    .join(", ");

  const payWith = async (method: Method) => {
    setPaying(method);
    try {
      await pay(order.id, method);
      router.back();
      toast.show({ label: `Paid ${order.total}` });
    } catch (error) {
      setPaying(undefined);
      toast.show({
        label:
          error instanceof Error && error.message
            ? error.message
            : "Couldn’t pay. Try again.",
      });
    }
  };

  return (
    <View
      className="gap-4 bg-background px-4 pt-6"
      style={{ paddingBottom: insets.bottom + 8 }}
    >
      <View className="flex-row items-center justify-between gap-3">
        <Typography.Heading type="h3" accessibilityRole="header">
          Pay {ownerFirstName}
        </Typography.Heading>
        <PressableFeedback
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full bg-default"
        >
          <SymbolView
            name={{ ios: "xmark", android: "close" }}
            size={16}
            tintColor={foreground}
          />
        </PressableFeedback>
      </View>

      <View className="flex-row items-baseline justify-between gap-3 border-y border-border py-3.5">
        <View className="min-w-0 flex-1 gap-0.5">
          <Typography weight="semibold" className="font-mono">
            {order.code}
          </Typography>
          <Typography type="body-sm" color="muted">
            {detail}
          </Typography>
        </View>
        <Typography type="h3" weight="bold" className="tabular-nums">
          {order.total}
        </Typography>
      </View>

      <View className="gap-3">
        <PressableFeedback
          accessibilityRole="button"
          accessibilityLabel={
            wallet === "apple_pay"
              ? "Pay with Apple Pay"
              : "Pay with Google Pay"
          }
          isDisabled={!!paying}
          onPress={() => payWith(wallet)}
          className="h-[52px] flex-row items-center justify-center gap-1.5 rounded-full bg-foreground"
        >
          {paying === wallet ? (
            <ActivityIndicator color={walletText} />
          ) : wallet === "apple_pay" ? (
            <>
              <SymbolView name="apple.logo" size={20} tintColor={walletText} />
              <Typography weight="semibold" className="text-lg text-background">
                Pay
              </Typography>
            </>
          ) : (
            <Typography weight="medium" className="text-background">
              Pay with Google Pay
            </Typography>
          )}
        </PressableFeedback>

        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="outlined"
            disabled={!!paying}
            onPress={() => payWith("card")}
            modifiers={large}
          >
            <Text style={{ width: "100%" }} modifiers={fullWidth}>
              {paying === "card" ? "Paying…" : "Pay by card"}
            </Text>
          </Button>
        </Host>
      </View>

      <View className="flex-row gap-2">
        <SymbolView
          name={{ ios: "lock", android: "lock" }}
          size={16}
          tintColor={muted}
        />
        <Typography type="body-sm" color="muted" className="flex-1">
          Paid through our payment partner. {ownerFirstName} is paid after you
          collect. Full refund if they can’t finish.
        </Typography>
      </View>
    </View>
  );
}
