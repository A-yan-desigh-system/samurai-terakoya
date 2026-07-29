import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/db";
import { analyzeMemo } from "@/lib/ai/analyze";

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({ memo: z.string().min(1, "打合せメモを入力してください") });

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "入力が不正です" },
      { status: 400 },
    );
  }

  const repo = getRepository();
  const project = await repo.getProject(id);
  if (!project) {
    return NextResponse.json({ error: "案件が見つかりません" }, { status: 404 });
  }

  await repo.updateProjectMemo(id, parsed.data.memo);
  const checkItems = await repo.listCheckItems();

  const { missingItems, extractedContext, usedAI } = await analyzeMemo({
    project: { ...project, memo: parsed.data.memo },
    memo: parsed.data.memo,
    checkItems,
  });

  const analysisResults = await repo.replaceAnalysisResults(id, missingItems);

  return NextResponse.json({ analysisResults, extractedContext, usedAI });
}
