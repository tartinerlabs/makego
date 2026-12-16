"use client";

import { Separator, toast } from "@heroui/react";
import {
  ChatAttachment,
  ChatAttachmentGroup,
  ChatAttachmentInput,
  ChatConversation,
  ChatMessage,
  PromptInput,
  useChatConversation,
} from "@heroui-pro/react";
import { sendChatMessageAction } from "@web/lib/actions";
import type { ChatMessage as Message } from "@web/lib/data/types";
import { formatDateTime } from "@web/lib/format";
import { ArrowUp, ImageIcon, ImagePlus } from "lucide-react";
import { useEffect, useOptimistic, useState, useTransition } from "react";

/** Mock photo keys from the data layer, described for screen readers. */
const PHOTO_ALT: Record<string, string> = {
  bed: "Photo of the finished prints on the print bed",
  hand: "Photo of the prints in hand",
};

type Props = {
  jobId: string;
  messages: Message[];
  firstUnreadId?: string;
  customerFirstName: string;
  canSend: boolean;
  readOnly: boolean;
  emptyText: string;
};

/** The message log and, while the chat is open, the composer. */
export function ChatThread({
  jobId,
  messages,
  firstUnreadId,
  customerFirstName,
  canSend,
  readOnly,
  emptyText,
}: Props) {
  const [draft, setDraft] = useState("");
  // Photo uploads have no storage yet: a picked photo is sent as the mock "bed" photo
  const [photo, setPhoto] = useState<string>();
  const [shown, addShown] = useOptimistic(messages, (state, sent: Message) => [
    ...state,
    sent,
  ]);
  const [isPending, startTransition] = useTransition();

  const unreadAt = firstUnreadId
    ? shown.findIndex((m) => m.id === firstUnreadId)
    : -1;
  const unreadCount =
    unreadAt < 0
      ? 0
      : shown.slice(unreadAt).filter((m) => m.kind === "theirs").length;

  const send = () => {
    const text = draft.trim();
    if ((!text && !photo) || isPending) return;
    const sentPhoto = photo;
    setDraft("");
    setPhoto(undefined);
    startTransition(async () => {
      addShown({
        id: `pending-${Date.now()}`,
        kind: "mine",
        text: text || undefined,
        photo: sentPhoto,
        at: new Date().toISOString(),
      });
      const result = await sendChatMessageAction(jobId, text, sentPhoto);
      if (!result.ok) {
        // Keep what they wrote so nothing is lost
        setDraft(text);
        setPhoto(sentPhoto);
        toast.danger(result.error);
      }
    });
  };

  return (
    <>
      <ChatConversation
        aria-label={`Chat with ${customerFirstName}${readOnly ? ", read-only" : ""}`}
        initial="instant"
        className="min-h-0 flex-1"
      >
        <ChatConversation.Content className="max-w-none gap-3 p-6">
          {shown.length === 0 && (
            <p className="my-auto text-center text-sm text-muted">
              {emptyText}
            </p>
          )}
          {shown.map((m, i) => (
            <div key={m.id} className="contents">
              {i === unreadAt && unreadCount > 0 && (
                <div className="flex items-center gap-3 text-xs font-medium text-accent">
                  <Separator className="flex-1" />
                  <span className="font-mono tabular-nums">
                    {unreadCount} new
                  </span>
                  <Separator className="flex-1" />
                </div>
              )}
              <MessageRow message={m} />
            </div>
          ))}
        </ChatConversation.Content>
        <ScrollOnSend last={shown.at(-1)} />
      </ChatConversation>

      {canSend && (
        <div className="shrink-0 border-t border-separator px-4 pt-3 pb-4">
          <PromptInput
            layout="inline"
            value={draft}
            onValueChange={setDraft}
            onSubmit={send}
            status={isPending ? "submitted" : "ready"}
            lockInputOnRun={false}
          >
            <ChatAttachmentInput
              accept="image/*"
              multiple={false}
              onFilesSelected={(files) => {
                if (files.length > 0) setPhoto("bed");
              }}
            >
              <PromptInput.Shell>
                <PromptInput.Content>
                  {photo && (
                    <PromptInput.Attachments>
                      <ChatAttachmentGroup>
                        <ChatAttachment
                          mimeType="image/jpeg"
                          name={PHOTO_ALT[photo] ?? "Photo"}
                        >
                          <ChatAttachment.Preview>
                            <ChatAttachment.Icon />
                          </ChatAttachment.Preview>
                          <ChatAttachment.Remove
                            aria-label="Remove photo"
                            onPress={() => setPhoto(undefined)}
                          />
                        </ChatAttachment>
                      </ChatAttachmentGroup>
                    </PromptInput.Attachments>
                  )}
                  <PromptInput.TextArea
                    aria-label={`Message ${customerFirstName}`}
                    placeholder={`Message ${customerFirstName}`}
                  />
                </PromptInput.Content>
                <PromptInput.Toolbar>
                  <PromptInput.ToolbarStart>
                    <ChatAttachmentInput.Trigger
                      render={(triggerProps) => (
                        <PromptInput.Action
                          {...triggerProps}
                          aria-label="Add a photo"
                          tooltip="Add a photo"
                        >
                          <ImagePlus aria-hidden className="size-4" />
                        </PromptInput.Action>
                      )}
                    />
                  </PromptInput.ToolbarStart>
                  <PromptInput.ToolbarEnd>
                    <PromptInput.Send
                      aria-label="Send"
                      isDisabled={isPending || (!draft.trim() && !photo)}
                    >
                      <ArrowUp aria-hidden className="size-4" />
                    </PromptInput.Send>
                  </PromptInput.ToolbarEnd>
                </PromptInput.Toolbar>
              </PromptInput.Shell>
            </ChatAttachmentInput>
          </PromptInput>
        </div>
      )}
    </>
  );
}

/** Bring the view back to the latest message after the owner sends one. */
function ScrollOnSend({ last }: { last?: Message }) {
  const { scrollToBottom } = useChatConversation();
  useEffect(() => {
    if (last?.kind === "mine") scrollToBottom();
  }, [last, scrollToBottom]);
  return null;
}

function MessageRow({ message: m }: { message: Message }) {
  if (m.kind === "system") {
    return <p className="my-1 text-center text-[13px] text-muted">{m.text}</p>;
  }

  const time = (
    <span className="font-mono text-xs text-muted tabular-nums">
      {m.id.startsWith("pending-") ? "Sending…" : formatDateTime(m.at)}
    </span>
  );
  const photo = m.photo && (
    <ChatMessage.Media>
      <figure
        role="img"
        aria-label={PHOTO_ALT[m.photo] ?? "Photo"}
        className="flex aspect-[260/176] w-[260px] max-w-full items-center justify-center rounded-xl border border-separator bg-default text-muted"
      >
        <ImageIcon aria-hidden className="size-8" />
      </figure>
    </ChatMessage.Media>
  );

  if (m.kind === "mine") {
    return (
      <ChatMessage.User className="gap-1">
        {photo}
        {m.text && (
          <ChatMessage.Bubble className="max-w-[420px] rounded-[16px_16px_4px_16px] bg-foreground px-3.5 py-2.5 text-background">
            <ChatMessage.Content>{m.text}</ChatMessage.Content>
          </ChatMessage.Bubble>
        )}
        {time}
      </ChatMessage.User>
    );
  }

  return (
    <ChatMessage.Assistant>
      <ChatMessage.Body className="items-start gap-1">
        {photo}
        {m.text && (
          <div className="max-w-[420px] rounded-[16px_16px_16px_4px] border border-separator bg-surface px-3.5 py-2.5">
            <ChatMessage.Content>{m.text}</ChatMessage.Content>
          </div>
        )}
        {time}
      </ChatMessage.Body>
    </ChatMessage.Assistant>
  );
}
