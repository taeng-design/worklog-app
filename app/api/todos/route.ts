import { NextRequest, NextResponse } from "next/server";
import { getDb, TodoRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = getDb();
  const done = req.nextUrl.searchParams.get("done");
  const logId = req.nextUrl.searchParams.get("log_id");
  let rows: TodoRow[];

  if (logId) {
    rows = db
      .prepare("SELECT * FROM todos WHERE log_id = ? ORDER BY done ASC, id ASC")
      .all(Number(logId)) as TodoRow[];
  } else if (done === "0" || done === "1") {
    rows = db
      .prepare("SELECT * FROM todos WHERE done = ? ORDER BY id DESC")
      .all(Number(done)) as TodoRow[];
  } else {
    rows = db
      .prepare("SELECT * FROM todos ORDER BY done ASC, due_date ASC, id DESC")
      .all() as TodoRow[];
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  if (!body.title)
    return NextResponse.json({ error: "title required" }, { status: 400 });
  const info = db
    .prepare(
      "INSERT INTO todos (log_id, title, done, due_date, project) VALUES (?, ?, 0, ?, ?)"
    )
    .run(
      body.log_id || null,
      body.title,
      body.due_date || null,
      body.project || null
    );
  const row = db
    .prepare("SELECT * FROM todos WHERE id = ?")
    .get(info.lastInsertRowid) as TodoRow;
  return NextResponse.json(row, { status: 201 });
}
