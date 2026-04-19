import { NextRequest, NextResponse } from "next/server";
import { getDb, TodoRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  const existing = db
    .prepare("SELECT * FROM todos WHERE id = ?")
    .get(params.id) as TodoRow | undefined;
  if (!existing)
    return NextResponse.json({ error: "not found" }, { status: 404 });

  const title = body.title ?? existing.title;
  const done =
    body.done === undefined ? existing.done : body.done ? 1 : 0;
  const due_date = body.due_date ?? existing.due_date;
  const project = body.project ?? existing.project;

  db.prepare(
    "UPDATE todos SET title=?, done=?, due_date=?, project=? WHERE id=?"
  ).run(title, done, due_date, project, params.id);
  const row = db
    .prepare("SELECT * FROM todos WHERE id = ?")
    .get(params.id) as TodoRow;
  return NextResponse.json(row);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getDb();
  db.prepare("DELETE FROM todos WHERE id = ?").run(params.id);
  return NextResponse.json({ ok: true });
}
