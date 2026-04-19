import { NextRequest, NextResponse } from "next/server";
import { getDb, todayStr, LogRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = getDb();
  const date = req.nextUrl.searchParams.get("date");
  if (date) {
    const rows = db
      .prepare("SELECT * FROM logs WHERE date = ? ORDER BY id DESC")
      .all(date) as LogRow[];
    return NextResponse.json(rows);
  }
  const rows = db
    .prepare("SELECT * FROM logs ORDER BY date DESC, id DESC")
    .all() as LogRow[];
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  const date = body.date || todayStr();
  const title = body.title || "";
  const content = body.content || "";
  const tags = JSON.stringify(Array.isArray(body.tags) ? body.tags : []);
  const mood = Number.isFinite(body.mood) ? body.mood : 3;
  const focus_area = body.focus_area || "";

  const info = db
    .prepare(
      "INSERT INTO logs (date, title, content, tags, mood, focus_area) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(date, title, content, tags, mood, focus_area);
  const row = db
    .prepare("SELECT * FROM logs WHERE id = ?")
    .get(info.lastInsertRowid) as LogRow;
  return NextResponse.json(row, { status: 201 });
}
