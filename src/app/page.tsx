"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import NightBackground from "@/components/NightBackground";
import CharacterAvatar from "@/components/CharacterAvatar";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const INITIAL_MESSAGE: Message = {
  id: "init",
  role: "assistant",
  content: "今日はどんな日だった？",
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return;

      const userMessage: Message = {
        id: Date.now().toString(),
        role: "user",
        content: content.trim(),
      };

      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);
      setIsLoading(true);

      try {
        const apiMessages = updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: apiMessages }),
        });

        if (!res.ok) throw new Error("API error");

        const data = await res.json();

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: data.message,
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content:
            "ごめん、少し繋がりにくいみたい。もう一度話しかけてくれる？",
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    },
    [messages, isLoading]
  );

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden">
      <NightBackground />

      <div className="relative z-10 flex flex-col h-full max-w-lg mx-auto w-full">
        {/* Header */}
        <header className="flex items-center gap-3 px-4 pt-10 pb-3 border-b border-white/10 backdrop-blur-sm">
          <CharacterAvatar size="sm" />
          <div>
            <h1 className="text-white/90 font-medium text-sm tracking-widest">
              蒼
            </h1>
            <p className="text-white/40 text-xs mt-0.5">
              いつでもここにいるよ
            </p>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400/70 animate-pulse" />
            <span className="text-white/30 text-xs">深夜の語らい</span>
          </div>
        </header>

        {/* Messages */}
        <div
          className="flex-1 overflow-y-auto px-4 py-6 space-y-6"
          style={{ scrollbarWidth: "thin" }}
        >
          {messages.map((msg, index) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              isLatest={index === messages.length - 1}
            />
          ))}

          {isLoading && (
            <div className="flex items-end gap-3">
              <CharacterAvatar size="xs" />
              <div
                className="rounded-2xl rounded-bl-sm px-4 py-3"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="typing-dot w-2 h-2 rounded-full bg-blue-300/60" />
                  <span className="typing-dot w-2 h-2 rounded-full bg-blue-300/60" />
                  <span className="typing-dot w-2 h-2 rounded-full bg-blue-300/60" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <ChatInput onSend={sendMessage} disabled={isLoading} />
      </div>
    </div>
  );
}
