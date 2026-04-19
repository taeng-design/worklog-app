import { NextRequest, NextResponse } from "next/server";
import { sql, initDb, todayStr, LogRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await initDb();
  const date = req.nextUrl.searchParams.get("date");
  if (date) {
    const rows = await sql`SELECT * FROM logs WHERE date = ${date} ORDER BY id DESC` as LogRow[];
    return NextResponse.json(rows);
  }
  const rows = await sql`SELECT * FROM logs ORDER BY date DESC, id DESC` as LogRow[];
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  await initDb();
  const body = await req.json().catch(() => ({}));
  const date = body.date || todayStr();
  const title = body.title || "";
  const content = body.content || "";
  const tags = JSON.stringify(Array.isArray(body.tags) ? body.tags : []);
  const mood = Number.isFinite(body.mood) ? body.mood : 3;
  const focus_area = body.focus_area || "";

  const inserted = await sql`
    INSERT INTO logs (date, title, content, tags, mood, focus_area)
    VALUES (${date}, ${title}, ${content}, ${tags}, ${mood}, ${focus_area})
    RETURNING *
  ` as LogRow[];
  return NextResponse.json(inserted[0], { status: 201 });
}
