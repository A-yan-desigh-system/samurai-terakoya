import CharacterAvatar from "./CharacterAvatar";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type Props = {
  message: Message;
  isLatest: boolean;
};

export default function ChatMessage({ message, isLatest }: Props) {
  const isAssistant = message.role === "assistant";

  if (isAssistant) {
    return (
      <div
        className={`flex items-end gap-3 ${isLatest ? "message-in" : ""}`}
      >
        <CharacterAvatar size="xs" />
        <div className="max-w-[78%]">
          <div
            className="rounded-2xl rounded-bl-sm px-4 py-3 text-sm leading-relaxed"
            style={{
              background: "rgba(30, 40, 90, 0.55)",
              border: "1px solid rgba(100, 130, 220, 0.2)",
              color: "rgba(220, 225, 255, 0.9)",
              backdropFilter: "blur(8px)",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-end justify-end ${isLatest ? "message-in" : ""}`}
    >
      <div className="max-w-[78%]">
        <div
          className="rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed"
          style={{
            background: "rgba(60, 75, 150, 0.5)",
            border: "1px solid rgba(120, 150, 240, 0.25)",
            color: "rgba(230, 235, 255, 0.92)",
            backdropFilter: "blur(8px)",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {message.content}
        </div>
      </div>
    </div>
  );
}
