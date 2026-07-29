const COLOR_BY_IMPORTANCE: Record<number, string> = {
  5: "#dc2626", // 赤
  4: "#ea580c", // オレンジ
  3: "#ca8a04", // 黄色
  2: "#65a30d", // 黄緑
  1: "#6b7280", // グレー
};

export default function ImportanceStars({
  importance,
  showLabel = true,
}: {
  importance: number;
  showLabel?: boolean;
}) {
  const color = COLOR_BY_IMPORTANCE[importance] ?? "#6b7280";
  const stars = "★".repeat(importance) + "☆".repeat(Math.max(0, 5 - importance));

  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap font-bold tracking-tight"
      style={{ color }}
    >
      <span aria-hidden>{stars}</span>
      {showLabel && <span className="text-xs font-normal text-zinc-500">重要度{importance}</span>}
    </span>
  );
}
