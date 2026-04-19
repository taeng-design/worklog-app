import { NextRequest, NextResponse } from "next/server";
import { sql, initDb, LogRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  const rows = await sql`SELECT * FROM logs WHERE id = ${params.id}` as LogRow[];
  const row = rows[0];
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  const body = await req.json().catch(() => ({}));
  const existing_rows = await sql`SELECT * FROM logs WHERE id = ${params.id}` as LogRow[];
  const existing = existing_rows[0];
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

  await sql`
    UPDATE logs SET date=${date}, title=${title}, content=${content}, tags=${tags}, mood=${mood}, focus_area=${focus_area}
    WHERE id=${params.id}
  `;

  const rows = await sql`SELECT * FROM logs WHERE id = ${params.id}` as LogRow[];
  return NextResponse.json(rows[0]);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  await sql`DELETE FROM logs WHERE id = ${params.id}`;
  return NextResponse.json({ ok: true });
}
