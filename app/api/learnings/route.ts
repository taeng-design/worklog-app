import { NextRequest, NextResponse } from "next/server";
import { sql, initDb, LearningRow, todayStr } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await initDb();
  const logId = req.nextUrl.searchParams.get("log_id");
  const category = req.nextUrl.searchParams.get("category");

  let rows: LearningRow[];
  if (logId && category) {
    rows = await sql`SELECT * FROM learnings WHERE log_id = ${logId} AND category = ${category} ORDER BY date DESC, id DESC` as LearningRow[];
  } else if (logId) {
    rows = await sql`SELECT * FROM learnings WHERE log_id = ${logId} ORDER BY date DESC, id DESC` as LearningRow[];
  } else if (category) {
    rows = await sql`SELECT * FROM learnings WHERE category = ${category} ORDER BY date DESC, id DESC` as LearningRow[];
  } else {
    rows = await sql`SELECT * FROM learnings ORDER BY date DESC, id DESC` as LearningRow[];
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  await initDb();
  const body = await req.json().catch(() => ({}));
  if (!body.content || typeof body.content !== "string" || !body.content.trim()) {
    return NextResponse.json({ error: "content is required" }, { status: 400 });
  }

  const inserted = await sql`
    INSERT INTO learnings (log_id, date, content, category, importance, apply_when)
    VALUES (
      ${body.log_id ?? null},
      ${body.date || todayStr()},
      ${body.content},
      ${body.category || "기타"},
      ${Number(body.importance) || 2},
      ${body.apply_when || null}
    )
    RETURNING *
  ` as LearningRow[];
  return NextResponse.json(inserted[0], { status: 201 });
}
