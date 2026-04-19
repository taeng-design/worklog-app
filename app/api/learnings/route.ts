import { NextRequest, NextResponse } from "next/server";
import { getDb, LearningRow, todayStr } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = getDb();
  const logId = req.nextUrl.searchParams.get("log_id");
  const category = req.nextUrl.searchParams.get("category");

  const where: string[] = [];
  const args: (string | number)[] = [];
  if (logId) {
    where.push("log_id = ?");
    args.push(logId);
  }
  if (category) {
    where.push("category = ?");
    args.push(category);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const rows = db
    .prepare(`SELECT * FROM learnings ${whereSql} ORDER BY date DESC, id DESC`)
    .all(...args) as LearningRow[];
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  if (!body.content || typeof body.content !== "string" || !body.content.trim()) {
    return NextResponse.json({ error: "content is required" }, { status: 400 });
  }
  const info = db
    .prepare(
      "INSERT INTO learnings (log_id, date, content, category, importance, apply_when) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(
      body.log_id ?? null,
      body.date || todayStr(),
      body.content,
      body.category || "기타",
      Number(body.importance) || 2,
      body.apply_when || null
    );
  const row = db
    .prepare("SELECT * FROM learnings WHERE id = ?")
    .get(info.lastInsertRowid) as LearningRow;
  return NextResponse.json(row, { status: 201 });
}
