import { Button, Host, Picker, Text } from "@expo/ui";
import { Picker as SwiftPicker, Text as SwiftText } from "@expo/ui/swift-ui";
import {
  controlSize,
  frame,
  pickerStyle,
  tag,
} from "@expo/ui/swift-ui/modifiers";
import { useOrders } from "@mobile/data/store";
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Typography, useThemeColor, useToast } from "heroui-native";
import { EmptyState } from "heroui-native-pro";
import { useState, useTransition } from "react";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const TIMES = ["Morning", "Afternoon", "Evening"] as const;

/** The next 5 days from tomorrow, e.g. { short: "Mon 21", full: "Mon 21 Dec" }. */
const nextDays = () =>
  [1, 2, 3, 4, 5].map((n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    const short = `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;
    return { short, full: `${short} ${MONTHS[d.getMonth()]}` };
  });

export default function RescheduleScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { orders, sendMessage } = useOrders();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const [accent, muted] = useThemeColor(["accent", "muted"]);
  const [days] = useState(nextDays);
  const [day, setDay] = useState(days[0].full);
  const [time, setTime] = useState<(typeof TIMES)[number]>("Evening");
  const [isPending, startTransition] = useTransition();

  const order = orders.find((o) => o.id === orderId);
  const owner = order?.owner;

  if (!order || !owner) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="w-full max-w-2xl self-center flex-grow justify-center p-4"
      >
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <SymbolView name="calendar" size={26} tintColor={muted} />
            </EmptyState.Media>
            <EmptyState.Title className="font-semibold">
              No pickup for this order
            </EmptyState.Title>
            <EmptyState.Description>
              You can ask for another time once a maker has your order.
            </EmptyState.Description>
          </EmptyState.Header>
        </EmptyState>
      </ScrollView>
    );
  }

  const firstName = owner.name.replace(/\s+\S\.$/, "");
  const current = order.pickup?.window;

  const ask = () => {
    const text = `Can I collect on ${day}, ${time.toLowerCase()} instead?`;
    startTransition(async () => {
      try {
        await sendMessage(order.id, text);
        router.replace({
          pathname: "/orders/chat/[orderId]",
          params: { orderId: order.id },
        });
      } catch {
        toast.show({ label: "Couldn’t send your message. Try again." });
      }
    });
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="flex-1"
        contentContainerClassName="w-full max-w-2xl self-center p-4 gap-6"
      >
        {current ? (
          <Typography.Paragraph type="body-sm" color="muted">
            Your pickup time now:{" "}
            <Typography type="body-sm" weight="medium">
              {current}
            </Typography>
          </Typography.Paragraph>
        ) : null}

        <View className="gap-2">
          <Typography type="body-sm" weight="medium" color="muted">
            Day
          </Typography>
          {Platform.OS === "ios" ? (
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ width: "100%" }}
            >
              <SwiftPicker
                label="Day"
                selection={day}
                onSelectionChange={(value: string) => setDay(value)}
                modifiers={[pickerStyle("segmented")]}
              >
                {days.map((d) => (
                  <SwiftText key={d.full} modifiers={[tag(d.full)]}>
                    {d.short}
                  </SwiftText>
                ))}
              </SwiftPicker>
            </Host>
          ) : (
            <Host matchContents seedColor={accent}>
              <Picker
                selectedValue={day}
                onValueChange={setDay}
                appearance="menu"
                accessibilityLabel="Day"
              >
                {days.map((d) => (
                  <Picker.Item key={d.full} label={d.full} value={d.full} />
                ))}
              </Picker>
            </Host>
          )}
        </View>

        <View className="gap-2">
          <Typography type="body-sm" weight="medium" color="muted">
            Time
          </Typography>
          {Platform.OS === "ios" ? (
            <Host
              matchContents={{ vertical: true }}
              seedColor={accent}
              style={{ width: "100%" }}
            >
              <SwiftPicker
                label="Time"
                selection={time}
                onSelectionChange={(value: (typeof TIMES)[number]) =>
                  setTime(value)
                }
                modifiers={[pickerStyle("segmented")]}
              >
                {TIMES.map((t) => (
                  <SwiftText key={t} modifiers={[tag(t)]}>
                    {t}
                  </SwiftText>
                ))}
              </SwiftPicker>
            </Host>
          ) : (
            <Host matchContents seedColor={accent}>
              <Picker
                selectedValue={time}
                onValueChange={setTime}
                appearance="menu"
                accessibilityLabel="Time"
              >
                {TIMES.map((t) => (
                  <Picker.Item key={t} label={t} value={t} />
                ))}
              </Picker>
            </Host>
          )}
        </View>
      </ScrollView>

      <View
        className="gap-2 bg-background px-4 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <Typography type="body-xs" color="muted" align="center">
          Nothing changes until {firstName} says yes in chat.
        </Typography>
        <Host
          matchContents={{ vertical: true }}
          seedColor={accent}
          style={{ width: "100%" }}
        >
          <Button
            variant="filled"
            disabled={isPending}
            onPress={ask}
            modifiers={Platform.OS === "ios" ? [controlSize("large")] : []}
          >
            <Text
              style={{ width: "100%" }}
              modifiers={
                Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : []
              }
            >
              {`Ask ${firstName}`}
            </Text>
          </Button>
        </Host>
      </View>
    </View>
  );
}
