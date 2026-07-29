import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const repo = getRepository();
  const project = await repo.getProject(id);
  if (!project) {
    return NextResponse.json({ error: "案件が見つかりません" }, { status: 404 });
  }
  const analysisResults = await repo.listAnalysisResults(id);
  return NextResponse.json({ project, analysisResults });
}

const updateSchema = z.object({ memo: z.string() });

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }

  const repo = getRepository();
  const project = await repo.updateProjectMemo(id, parsed.data.memo);
  return NextResponse.json({ project });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const repo = getRepository();
  await repo.deleteProject(id);
  return NextResponse.json({ ok: true });
}
