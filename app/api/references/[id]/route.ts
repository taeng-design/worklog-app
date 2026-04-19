import { NextRequest, NextResponse } from "next/server";
import { getDb, RefRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  const existing = db
    .prepare("SELECT * FROM refs WHERE id = ?")
    .get(params.id) as RefRow | undefined;
  if (!existing)
    return NextResponse.json({ error: "not found" }, { status: 404 });
  const title = body.title ?? existing.title;
  const url = body.url ?? existing.url;
  const memo = body.memo ?? existing.memo;
  const log_id = body.log_id === undefined ? existing.log_id : body.log_id;
  db.prepare(
    "UPDATE refs SET title=?, url=?, memo=?, log_id=? WHERE id=?"
  ).run(title, url, memo, log_id, params.id);
  const row = db
    .prepare("SELECT * FROM refs WHERE id = ?")
    .get(params.id) as RefRow;
  return NextResponse.json(row);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  db.prepare("DELETE FROM refs WHERE id = ?").run(params.id);
  return NextResponse.json({ ok: true });
}
