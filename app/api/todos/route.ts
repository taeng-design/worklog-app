import { NextRequest, NextResponse } from "next/server";
import { sql, initDb, TodoRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await initDb();
  const done = req.nextUrl.searchParams.get("done");
  const logId = req.nextUrl.searchParams.get("log_id");
  let rows: TodoRow[];

  if (logId) {
    rows = await sql`SELECT * FROM todos WHERE log_id = ${Number(logId)} ORDER BY done ASC, id ASC` as TodoRow[];
  } else if (done === "0" || done === "1") {
    rows = await sql`SELECT * FROM todos WHERE done = ${Number(done)} ORDER BY id DESC` as TodoRow[];
  } else {
    rows = await sql`SELECT * FROM todos ORDER BY done ASC, due_date ASC, id DESC` as TodoRow[];
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  await initDb();
  const body = await req.json().catch(() => ({}));
  if (!body.title)
    return NextResponse.json({ error: "title required" }, { status: 400 });

  const inserted = await sql`
    INSERT INTO todos (log_id, title, done, due_date, project)
    VALUES (${body.log_id || null}, ${body.title}, 0, ${body.due_date || null}, ${body.project || null})
    RETURNING *
  ` as TodoRow[];
  return NextResponse.json(inserted[0], { status: 201 });
}
