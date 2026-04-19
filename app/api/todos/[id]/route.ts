import { NextRequest, NextResponse } from "next/server";
import { sql, initDb, TodoRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  const body = await req.json().catch(() => ({}));
  const existing_rows = await sql`SELECT * FROM todos WHERE id = ${params.id}` as TodoRow[];
  const existing = existing_rows[0];
  if (!existing)
    return NextResponse.json({ error: "not found" }, { status: 404 });

  const title = body.title ?? existing.title;
  const done =
    body.done === undefined ? existing.done : body.done ? 1 : 0;
  const due_date = body.due_date ?? existing.due_date;
  const project = body.project ?? existing.project;

  await sql`UPDATE todos SET title=${title}, done=${done}, due_date=${due_date}, project=${project} WHERE id=${params.id}`;
  const rows = await sql`SELECT * FROM todos WHERE id = ${params.id}` as TodoRow[];
  return NextResponse.json(rows[0]);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  await sql`DELETE FROM todos WHERE id = ${params.id}`;
  return NextResponse.json({ ok: true });
}
