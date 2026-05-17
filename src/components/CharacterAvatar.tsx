type Props = {
  size?: "xs" | "sm" | "md";
};

const sizeMap = {
  xs: { container: "w-8 h-8", text: "text-base" },
  sm: { container: "w-10 h-10", text: "text-xl" },
  md: { container: "w-14 h-14", text: "text-3xl" },
};

export default function CharacterAvatar({ size = "sm" }: Props) {
  const { container, text } = sizeMap[size];

  return (
    <div
      className={`${container} rounded-full flex items-center justify-center flex-shrink-0 char-glow`}
      style={{
        background:
          "radial-gradient(circle at 35% 35%, rgba(80, 100, 200, 0.6), rgba(30, 40, 100, 0.9))",
        border: "1px solid rgba(100, 130, 220, 0.4)",
      }}
    >
      <span className={text} role="img" aria-label="蒼">
        🌙
      </span>
    </div>
  );
}
