import { Host, TextInput, useNativeState } from "@expo/ui";
import { Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Avatar,
  Chip,
  PressableFeedback,
  Separator,
  Typography,
  useThemeColor,
  useToast,
} from "heroui-native";
import { EmptyState } from "heroui-native-pro";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  View,
  type ViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { statusLabel } from "@/data/mock";
import { useOrders } from "@/data/store";

export default function OrderChatScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { orders, markRead, sendMessage } = useOrders();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const accent = useThemeColor("accent");
  const accentForeground = useThemeColor("accent-foreground");
  const muted = useThemeColor("muted");
  const border = useThemeColor("border");
  const draft = useNativeState("");
  const scrollRef = useRef<ScrollViewInstance>(null);
  const rootRef = useRef<ViewInstance>(null);
  const [topOffset, setTopOffset] = useState(0);
  const [keyboardShown, setKeyboardShown] = useState(false);

  const order = orders.find((o) => o.id === orderId);
  const chat = order?.chat;
  const owner = order?.owner;

  // Remember where the unread messages started, so the divider stays visible
  // after markRead drops it from the store.
  const [divider] = useState(() => {
    const messages = chat?.messages ?? [];
    const index = messages.findIndex((m) => m.kind === "divider");
    return index >= 0 && messages[index + 1]
      ? { text: messages[index].text, beforeId: messages[index + 1].id }
      : null;
  });

  const needsRead =
    (order?.unread ?? 0) > 0 ||
    (chat?.messages.some((m) => m.kind === "divider") ?? false);

  useEffect(() => {
    if (needsRead) markRead(orderId);
  }, [needsRead, markRead, orderId]);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => {
        setKeyboardShown(true);
        scrollRef.current?.scrollToEnd({ animated: true });
      },
    );
    const hide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardShown(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (!order || !owner || !chat) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="flex-grow justify-center p-4"
      >
        <Stack.Screen options={{ title: "Chat" }} />
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <SymbolView
                name="bubble.left.and.bubble.right"
                size={26}
                tintColor={muted}
              />
            </EmptyState.Media>
            <EmptyState.Title>No chat for this order</EmptyState.Title>
            <EmptyState.Description>
              The chat opens when an owner accepts your request.
            </EmptyState.Description>
          </EmptyState.Header>
        </EmptyState>
      </ScrollView>
    );
  }

  const ownerFirstName = owner.name.replace(/\s+\S\.$/, "");
  const subtitle = `${order.title} · ${statusLabel[order.status]}`;

  const header = (
    <Stack.Screen
      options={{
        title: owner.name,
        headerTitle: () => (
          <View
            className="flex-row items-center gap-2"
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${owner.name}, ${subtitle}`}
          >
            <Avatar size="sm" alt={owner.name}>
              <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
            </Avatar>
            <View className="shrink">
              <Typography weight="medium" numberOfLines={1}>
                {owner.name}
              </Typography>
              <Typography type="body-xs" color="muted" numberOfLines={1}>
                {subtitle}
              </Typography>
            </View>
          </View>
        ),
      }}
    />
  );

  if (chat.state === "deleted") {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        contentContainerClassName="flex-grow justify-center p-4"
      >
        {header}
        <EmptyState>
          <EmptyState.Header>
            <EmptyState.Media variant="icon">
              <SymbolView name="trash" size={26} tintColor={muted} />
            </EmptyState.Media>
            <EmptyState.Title>
              This chat was deleted on {chat.deletedOn}.
            </EmptyState.Title>
            <EmptyState.Description>
              Order details stay in Orders.
            </EmptyState.Description>
          </EmptyState.Header>
        </EmptyState>
      </ScrollView>
    );
  }

  const send = () => {
    const text = draft.get().trim();
    if (!text) return;
    sendMessage(order.id, text);
    draft.set("");
  };

  return (
    <View
      ref={rootRef}
      className="flex-1 bg-background"
      onLayout={() =>
        rootRef.current?.measureInWindow((_x, y) => setTopOffset(y))
      }
    >
      {header}
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={topOffset}
      >
        <ScrollView
          ref={scrollRef}
          contentInsetAdjustmentBehavior="automatic"
          className="flex-1 bg-background"
          contentContainerClassName="p-4 gap-3"
          keyboardDismissMode="interactive"
          onContentSizeChange={() =>
            scrollRef.current?.scrollToEnd({ animated: false })
          }
        >
          {chat.state === "ending" ? (
            <View className="flex-row items-center gap-3 rounded-2xl bg-surface-secondary p-3">
              <Typography.Paragraph type="body-sm" className="flex-1">
                Order complete. This chat and its photos are deleted on{" "}
                <Typography type="body-sm" weight="medium">
                  {chat.deletesOn}
                </Typography>
                .
              </Typography.Paragraph>
              <Chip size="sm" variant="soft" color="warning">
                <Chip.Label>{chat.daysLeft} days left</Chip.Label>
              </Chip>
            </View>
          ) : (
            <View className="flex-row items-center gap-2 rounded-2xl bg-surface-secondary p-3">
              <SymbolView name="clock" size={16} tintColor={muted} />
              <Typography.Paragraph
                type="body-sm"
                color="muted"
                className="flex-1"
              >
                Messages and photos are deleted 7 days after the order is
                complete.
              </Typography.Paragraph>
            </View>
          )}
          {chat.messages.map((m) => {
            const dividerRow =
              divider && divider.beforeId === m.id ? (
                <View
                  className="flex-row items-center gap-2 py-1"
                  accessibilityRole="text"
                  accessibilityLabel={`${divider.text} messages`}
                >
                  <View className="flex-1">
                    <Separator />
                  </View>
                  <Typography
                    type="body-xs"
                    weight="medium"
                    className="text-accent"
                  >
                    {divider.text}
                  </Typography>
                  <View className="flex-1">
                    <Separator />
                  </View>
                </View>
              ) : null;

            if (m.kind === "divider") return null;

            if (m.kind === "system") {
              return (
                <View key={m.id} className="gap-3">
                  {dividerRow}
                  <Typography.Paragraph
                    type="body-xs"
                    color="muted"
                    className="text-center"
                  >
                    {m.text}
                  </Typography.Paragraph>
                </View>
              );
            }

            const mine = m.kind === "mine";
            return (
              <View key={m.id} className="gap-3">
                {dividerRow}
                <View
                  className={`max-w-[80%] gap-1 ${mine ? "items-end self-end" : "items-start self-start"}`}
                >
                  <View
                    className={`gap-2 rounded-2xl px-3 py-2 ${mine ? "bg-accent" : "bg-surface"}`}
                  >
                    {m.photo ? (
                      <View
                        className="h-36 w-48 items-center justify-center rounded-xl bg-surface-secondary"
                        accessible
                        accessibilityRole="image"
                        accessibilityLabel="Photo"
                      >
                        <SymbolView name="photo" size={28} tintColor={muted} />
                      </View>
                    ) : null}
                    {m.text ? (
                      <Typography.Paragraph
                        className={mine ? "text-accent-foreground" : undefined}
                      >
                        {m.text}
                      </Typography.Paragraph>
                    ) : null}
                  </View>
                  {m.time ? (
                    <Typography type="body-xs" color="muted">
                      {m.time}
                    </Typography>
                  ) : null}
                </View>
              </View>
            );
          })}
        </ScrollView>

        <View
          className="flex-row items-center gap-2 border-t border-border bg-surface px-3 pt-2"
          style={{ paddingBottom: (keyboardShown ? 0 : insets.bottom) + 8 }}
        >
          <PressableFeedback
            accessibilityRole="button"
            accessibilityLabel="Attach a photo"
            className="size-11 items-center justify-center"
            onPress={() =>
              toast.show({ label: "Sending photos is coming soon" })
            }
          >
            <SymbolView
              name={{ ios: "photo", android: "image" }}
              size={22}
              tintColor={accent}
            />
          </PressableFeedback>
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ flex: 1 }}
          >
            <TextInput
              value={draft}
              placeholder={`Message ${ownerFirstName}`}
              accessibilityLabel={`Message ${ownerFirstName}`}
              returnKeyType="send"
              onSubmitEditing={send}
              style={{
                width: "100%",
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: border,
              }}
            />
          </Host>
          <PressableFeedback
            accessibilityRole="button"
            accessibilityLabel="Send message"
            className="size-11 items-center justify-center rounded-full bg-accent"
            onPress={send}
          >
            <SymbolView
              name={{ ios: "arrow.up", android: "arrow_upward" }}
              size={20}
              tintColor={accentForeground}
            />
          </PressableFeedback>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
