import { NextRequest, NextResponse } from "next/server";
import { sql, initDb, RefRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  const body = await req.json().catch(() => ({}));
  const existing_rows = await sql`SELECT * FROM refs WHERE id = ${params.id}` as RefRow[];
  const existing = existing_rows[0];
  if (!existing)
    return NextResponse.json({ error: "not found" }, { status: 404 });

  const title = body.title ?? existing.title;
  const url = body.url ?? existing.url;
  const memo = body.memo ?? existing.memo;
  const log_id = body.log_id === undefined ? existing.log_id : body.log_id;

  await sql`UPDATE refs SET title=${title}, url=${url}, memo=${memo}, log_id=${log_id} WHERE id=${params.id}`;
  const rows = await sql`SELECT * FROM refs WHERE id = ${params.id}` as RefRow[];
  return NextResponse.json(rows[0]);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  await sql`DELETE FROM refs WHERE id = ${params.id}`;
  return NextResponse.json({ ok: true });
}
