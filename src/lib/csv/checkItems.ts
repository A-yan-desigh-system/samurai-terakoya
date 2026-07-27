import Papa from "papaparse";
import type { BuildingTypeTag, CheckItem, CheckItemInput } from "@/lib/types";

export const CHECK_ITEM_CSV_COLUMNS = [
  "category",
  "subcategory",
  "item",
  "importance",
  "reason",
  "question",
  "law",
  "building_type",
  "keywords",
] as const;

const VALID_BUILDING_TYPES: BuildingTypeTag[] = [
  "共通",
  "急性期病院",
  "地域医療支援病院",
  "災害拠点病院",
  "ZEB",
];

export function checkItemsToCsv(items: CheckItem[]): string {
  const rows = items.map((item) => ({
    category: item.category,
    subcategory: item.subcategory ?? "",
    item: item.item,
    importance: item.importance,
    reason: item.reason,
    question: item.question,
    law: item.law ?? "",
    building_type: item.building_type,
    keywords: item.keywords.join(";"),
  }));
  return Papa.unparse({ fields: [...CHECK_ITEM_CSV_COLUMNS], data: rows });
}

export interface CsvParseResult {
  items: CheckItemInput[];
  errors: string[];
}

export function csvToCheckItemInputs(csvText: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const errors: string[] = parsed.errors.map(
    (e) => `${e.row != null ? `${e.row + 2}行目: ` : ""}${e.message}`,
  );

  const items: CheckItemInput[] = [];
  parsed.data.forEach((row, index) => {
    const rowNumber = index + 2; // header is row 1
    const category = row.category?.trim();
    const item = row.item?.trim();
    const reason = row.reason?.trim();
    const question = row.question?.trim();
    const importanceRaw = row.importance?.trim();
    const buildingTypeRaw = (row.building_type?.trim() || "共通") as BuildingTypeTag;

    if (!category || !item || !reason || !question) {
      errors.push(`${rowNumber}行目: category / item / reason / question は必須です`);
      return;
    }

    const importance = Number(importanceRaw);
    if (!Number.isInteger(importance) || importance < 1 || importance > 5) {
      errors.push(`${rowNumber}行目: importance は1〜5の整数で指定してください`);
      return;
    }

    if (!VALID_BUILDING_TYPES.includes(buildingTypeRaw)) {
      errors.push(
        `${rowNumber}行目: building_type は ${VALID_BUILDING_TYPES.join(" / ")} のいずれかです`,
      );
      return;
    }

    items.push({
      category,
      subcategory: row.subcategory?.trim() || null,
      item,
      importance: importance as 1 | 2 | 3 | 4 | 5,
      reason,
      question,
      law: row.law?.trim() || null,
      building_type: buildingTypeRaw,
      keywords: row.keywords
        ? row.keywords
            .split(";")
            .map((k) => k.trim())
            .filter(Boolean)
        : [],
    });
  });

  return { items, errors };
}
