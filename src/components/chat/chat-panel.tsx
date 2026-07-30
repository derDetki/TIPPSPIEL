"use client";

import { useEffect, useRef, useState, useEffectEvent } from "react";
import { deleteChatAction, sendChatAction } from "@/app/actions/chat";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Avatar } from "@/components/ui/avatar";

export type ChatMessageView = {
  id: string;
  body: string;
  createdAt: string;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
};

export function ChatPanel({
  groupId,
  currentUserId,
  initialMessages,
  labels,
  locale,
}: {
  groupId: string;
  currentUserId: string;
  initialMessages: ChatMessageView[];
  locale: string;
  labels: {
    placeholder: string;
    send: string;
    empty: string;
    you: string;
    delete: string;
    deleteConfirm: string;
  };
}) {
  const [messages, setMessages] = useState(initialMessages);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const onPoll = useEffectEvent(async () => {
    const qs = new URLSearchParams({ groupId });

    try {
      const res = await fetch(`/api/chat?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { messages: ChatMessageView[] };
      setMessages(data.messages);
    } catch {
      // ignore transient poll errors
    }
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      void onPoll();
    }, 3000);
    return () => window.clearInterval(id);
  }, [groupId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <div className="flex min-h-[28rem] flex-col rounded-lg border border-gold-500/15 bg-surface/60">
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="text-sm text-muted">{labels.empty}</p>
        ) : (
          messages.map((message) => {
            const mine = message.userId === currentUserId;
            return (
              <div
                key={message.id}
                className={`flex max-w-[90%] gap-2 ${
                  mine ? "ml-auto flex-row-reverse" : ""
                }`}
              >
                <Avatar
                  name={message.displayName}
                  src={message.avatarUrl}
                  size="md"
                  className="mt-0.5"
                />
                <div
                  className={`rounded-md px-3 py-2 text-sm ${
                    mine
                      ? "bg-gold-500/15 text-foreground"
                      : "bg-night-800 text-silver-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] tracking-wide text-muted">
                      {mine ? labels.you : message.displayName} ·{" "}
                      {new Intl.DateTimeFormat(locale, {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(message.createdAt))}
                    </p>
                    {mine ? (
                      <form action={deleteChatAction}>
                        <input
                          type="hidden"
                          name="messageId"
                          value={message.id}
                        />
                        <ConfirmButton
                          confirmMessage={labels.deleteConfirm}
                          className="text-[11px] text-muted hover:text-danger"
                        >
                          {labels.delete}
                        </ConfirmButton>
                      </form>
                    ) : null}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words">
                    {message.body}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        action={sendChatAction}
        className="flex gap-2 border-t border-gold-500/10 p-3"
      >
        <input type="hidden" name="groupId" value={groupId} />
        <input
          name="body"
          required
          maxLength={500}
          placeholder={labels.placeholder}
          className="min-h-11 flex-1 rounded-md border border-gold-500/20 bg-night-800 px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
        />
        <button
          type="submit"
          className="min-h-11 rounded-md bg-gold-500 px-4 text-sm font-semibold text-night-950 hover:bg-gold-400"
        >
          {labels.send}
        </button>
      </form>
    </div>
  );
}
