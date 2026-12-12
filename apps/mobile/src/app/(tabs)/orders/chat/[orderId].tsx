import { Host, TextInput, useNativeState } from "@expo/ui";
import { statusLabel } from "@mobile/data/mock";
import { toChatMessages } from "@mobile/data/orders";
import { useOrders } from "@mobile/data/store";
import { useTRPC } from "@mobile/lib/trpc";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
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

export default function OrderChatScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { orders, markRead, sendMessage } = useOrders();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const accent = useThemeColor("accent");
  const accentForeground = useThemeColor("accent-foreground");
  const muted = useThemeColor("muted");
  const border = useThemeColor("border");
  const background = useThemeColor("background");
  const draft = useNativeState("");
  const scrollRef = useRef<ScrollViewInstance>(null);
  const rootRef = useRef<ViewInstance>(null);
  const [topOffset, setTopOffset] = useState(0);
  const [keyboardShown, setKeyboardShown] = useState(false);

  const order = orders.find((o) => o.id === orderId);
  const chat = order?.chat;
  const owner = order?.owner;

  // Opening the chat marks the maker's messages as read on the server.
  const trpc = useTRPC();
  const chatQuery = useQuery({
    ...trpc.orders.chat.queryOptions({ id: orderId }),
    enabled: !!chat && chat.state !== "deleted",
  });
  const messages = chatQuery.data ? toChatMessages(chatQuery.data) : [];

  // Remember where the unread messages started, so the divider stays visible
  // after the chat is refetched as read.
  const [divider, setDivider] = useState<
    { text?: string; beforeId: string } | null | undefined
  >();
  if (divider === undefined && chatQuery.data) {
    const index = messages.findIndex((m) => m.kind === "divider");
    setDivider(
      index >= 0 && messages[index + 1]
        ? { text: messages[index].text, beforeId: messages[index + 1].id }
        : null,
    );
  }

  // Refresh the order list once, so its unread count clears.
  const marked = useRef(false);
  useEffect(() => {
    if (!chatQuery.isSuccess || marked.current) return;
    marked.current = true;
    markRead(orderId);
  }, [chatQuery.isSuccess, markRead, orderId]);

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
              The chat opens when a maker accepts your request.
            </EmptyState.Description>
          </EmptyState.Header>
        </EmptyState>
      </ScrollView>
    );
  }

  const ownerFirstName = owner.name.replace(/\s+\S\.$/, "");
  const status = statusLabel[order.status];

  const header = (
    <Stack.Screen
      options={{
        title: owner.name,
        // The ScrollView sits inside KeyboardAvoidingView, so iOS can't find it
        // for the scroll edge effect. A solid header keeps messages from
        // showing through the title.
        headerTransparent: false,
        headerShadowVisible: true,
        headerStyle: { backgroundColor: background },
        headerTitle: () => (
          <View
            className="flex-row items-center gap-2"
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${owner.name}, order ${order.code}, ${status}`}
          >
            <Avatar size="sm" alt={owner.name}>
              <Avatar.Fallback>{owner.initials}</Avatar.Fallback>
            </Avatar>
            <View className="shrink">
              <Typography weight="medium" numberOfLines={1}>
                {owner.name}
              </Typography>
              <Typography type="body-xs" color="muted" numberOfLines={1}>
                <Typography type="body-xs" color="muted" className="font-mono">
                  {order.code}
                </Typography>
                {` · ${status}`}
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
    draft.set("");
    sendMessage(order.id, text).catch((error: Error) => {
      draft.set(text);
      toast.show({ label: error.message });
    });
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
            <Typography.Paragraph
              type="body-xs"
              color="muted"
              align="center"
              className="px-4"
            >
              Only you and {ownerFirstName} can see this chat. It’s deleted 7
              days after pickup.
            </Typography.Paragraph>
          )}
          {messages.map((m) => {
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
                  <Typography type="body-xs" weight="medium">
                    {divider.text}
                  </Typography>
                  <View className="flex-1">
                    <Separator />
                  </View>
                </View>
              ) : null;

            if (m.kind === "divider") return null;

            if (m.kind === "system") {
              const ready = m.text?.startsWith("Ready to collect") ?? false;
              return (
                <View key={m.id} className="gap-3">
                  {dividerRow}
                  <View
                    className={`max-w-[90%] self-center rounded-full px-3 py-1.5 ${ready ? "bg-success-soft" : "bg-default"}`}
                  >
                    <Typography.Paragraph
                      type="body-sm"
                      color={ready ? undefined : "muted"}
                      align="center"
                      className={
                        ready ? "text-success-soft-foreground" : undefined
                      }
                    >
                      {m.text}
                    </Typography.Paragraph>
                  </View>
                </View>
              );
            }

            const mine = m.kind === "mine";
            const sender = mine ? "You" : ownerFirstName;
            const bubbleLabel = [
              m.photo ? `${sender} sent a photo` : `${sender} said`,
              m.text,
              m.time,
            ]
              .filter(Boolean)
              .join(", ");
            return (
              <View key={m.id} className="gap-3">
                {dividerRow}
                <View
                  className={`max-w-[80%] gap-1.5 ${mine ? "items-end self-end" : "items-start self-start"}`}
                  accessible
                  accessibilityLabel={bubbleLabel}
                >
                  {m.photo ? (
                    <View className="h-40 w-56 overflow-hidden rounded-[18px] bg-surface-secondary">
                      <Image
                        source={m.photo}
                        contentFit="cover"
                        transition={150}
                        accessible={false}
                        style={{ width: "100%", height: "100%" }}
                      />
                    </View>
                  ) : null}
                  {m.text ? (
                    <View
                      className={`rounded-[20px] px-3.5 py-2.5 ${mine ? "rounded-br-md bg-accent" : "rounded-bl-md border border-border bg-surface"}`}
                    >
                      <Typography.Paragraph
                        className={mine ? "text-accent-foreground" : undefined}
                      >
                        {m.text}
                      </Typography.Paragraph>
                    </View>
                  ) : null}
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
            accessibilityLabel="Send a photo"
            className="size-11 items-center justify-center rounded-full bg-default"
            onPress={() =>
              toast.show({ label: "Sending photos is coming soon" })
            }
          >
            <SymbolView
              name={{ ios: "camera", android: "photo_camera" }}
              size={20}
              tintColor={muted}
            />
          </PressableFeedback>
          <Host
            matchContents={{ vertical: true }}
            seedColor={accent}
            style={{ flex: 1 }}
          >
            <TextInput
              value={draft}
              placeholder="Message"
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
