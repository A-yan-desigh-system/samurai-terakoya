import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { csvToCheckItemInputs } from "@/lib/csv/checkItems";

export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "CSVファイルを選択してください" }, { status: 400 });
  }

  const csvText = await file.text();
  const { items, errors } = csvToCheckItemInputs(csvText);

  if (items.length === 0) {
    return NextResponse.json(
      { error: "有効な行がありませんでした", details: errors },
      { status: 400 },
    );
  }

  const repo = getRepository();
  const checkItems = await repo.bulkInsertCheckItems(items);

  return NextResponse.json({ checkItems, imported: checkItems.length, errors }, { status: 201 });
}
