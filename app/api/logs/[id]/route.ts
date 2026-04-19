import { NextRequest, NextResponse } from "next/server";
import { getDb, LogRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM logs WHERE id = ?")
    .get(params.id) as LogRow | undefined;
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  const existing = db
    .prepare("SELECT * FROM logs WHERE id = ?")
    .get(params.id) as LogRow | undefined;
  if (!existing)
    return NextResponse.json({ error: "not found" }, { status: 404 });

  const date = body.date ?? existing.date;
  const title = body.title ?? existing.title;
  const content = body.content ?? existing.content;
  const tags = body.tags
    ? JSON.stringify(Array.isArray(body.tags) ? body.tags : [])
    : existing.tags;
  const mood = Number.isFinite(body.mood) ? body.mood : existing.mood;
  const focus_area = body.focus_area ?? existing.focus_area;

  db.prepare(
    "UPDATE logs SET date=?, title=?, content=?, tags=?, mood=?, focus_area=? WHERE id=?"
  ).run(date, title, content, tags, mood, focus_area, params.id);

  const row = db
    .prepare("SELECT * FROM logs WHERE id = ?")
    .get(params.id) as LogRow;
  return NextResponse.json(row);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  db.prepare("DELETE FROM logs WHERE id = ?").run(params.id);
  return NextResponse.json({ ok: true });
}
