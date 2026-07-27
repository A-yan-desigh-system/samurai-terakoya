import { NextResponse } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/db";

export async function GET() {
  const repo = getRepository();
  const projects = await repo.listProjects();
  return NextResponse.json({ projects });
}

const createSchema = z.object({
  project_name: z.string().min(1, "案件名は必須です"),
  hospital_type: z.enum(["急性期病院", "地域医療支援病院", "災害拠点病院"]),
  beds: z.coerce.number().int().positive().nullable().optional(),
  floor_area: z.coerce.number().positive().nullable().optional(),
  structure: z.string().nullable().optional(),
  floors: z.coerce.number().int().positive().nullable().optional(),
  location: z.string().nullable().optional(),
  budget: z.string().nullable().optional(),
  construction_period: z.string().nullable().optional(),
  disaster_base_hospital: z.boolean().optional(),
  zeb: z.boolean().optional(),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "入力が不正です" },
      { status: 400 },
    );
  }

  const repo = getRepository();
  const project = await repo.createProject({
    project_name: parsed.data.project_name,
    hospital_type: parsed.data.hospital_type,
    beds: parsed.data.beds ?? null,
    floor_area: parsed.data.floor_area ?? null,
    structure: parsed.data.structure || null,
    floors: parsed.data.floors ?? null,
    location: parsed.data.location || null,
    budget: parsed.data.budget || null,
    construction_period: parsed.data.construction_period || null,
    disaster_base_hospital: parsed.data.disaster_base_hospital ?? false,
    zeb: parsed.data.zeb ?? false,
  });

  return NextResponse.json({ project }, { status: 201 });
}
