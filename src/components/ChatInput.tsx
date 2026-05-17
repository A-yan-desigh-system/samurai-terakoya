"use client";

import { useRef, useState, KeyboardEvent } from "react";

type Props = {
  onSend: (content: string) => void;
  disabled?: boolean;
};

export default function ChatInput({ onSend, disabled }: Props) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (!value.trim() || disabled) return;
    onSend(value);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className="px-4 pb-8 pt-3"
      style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
    >
      <div
        className="flex items-end gap-3 rounded-2xl px-4 py-3"
        style={{
          background: "rgba(15, 20, 50, 0.7)",
          border: "1px solid rgba(100, 130, 220, 0.2)",
          backdropFilter: "blur(12px)",
        }}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
          }}
          onKeyDown={handleKeyDown}
          placeholder="話しかけてみて..."
          disabled={disabled}
          rows={1}
          className="flex-1 bg-transparent outline-none text-sm leading-relaxed placeholder-white/25 disabled:opacity-50"
          style={{
            color: "rgba(220, 225, 255, 0.88)",
            resize: "none",
            maxHeight: "120px",
            minHeight: "24px",
            overflowY: "auto",
          }}
        />
        <button
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 disabled:opacity-30"
          style={{
            background:
              value.trim() && !disabled
                ? "linear-gradient(135deg, rgba(80, 110, 220, 0.8), rgba(60, 80, 180, 0.9))"
                : "rgba(80, 100, 180, 0.3)",
            border: "1px solid rgba(100, 140, 240, 0.3)",
          }}
          aria-label="送信"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: "rgba(200, 215, 255, 0.9)", transform: "rotate(90deg)" }}
          >
            <line x1="12" y1="19" x2="12" y2="5" />
            <polyline points="5 12 12 5 19 12" />
          </svg>
        </button>
      </div>
      <p className="text-center text-white/20 text-xs mt-3 tracking-wider">
        ここだけの話
      </p>
    </div>
  );
}
