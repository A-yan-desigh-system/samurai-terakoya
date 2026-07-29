import { getRepository } from "@/lib/db";
import { checkItemsToCsv } from "@/lib/csv/checkItems";

export async function GET() {
  const repo = getRepository();
  const checkItems = await repo.listCheckItems();
  const csv = checkItemsToCsv(checkItems);
  const bom = "﻿"; // Excelで文字化けしないようUTF-8 BOMを付与

  return new Response(bom + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="check_items.csv"`,
    },
  });
}
