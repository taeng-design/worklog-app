import { NextRequest, NextResponse } from "next/server";
import { getDb, RefRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = getDb();
  const logId = req.nextUrl.searchParams.get("log_id");
  let rows: RefRow[];
  if (logId) {
    rows = db
      .prepare("SELECT * FROM refs WHERE log_id = ? ORDER BY id DESC")
      .all(logId) as RefRow[];
  } else {
    rows = db
      .prepare("SELECT * FROM refs ORDER BY id DESC")
      .all() as RefRow[];
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  const info = db
    .prepare(
      "INSERT INTO refs (log_id, title, url, memo) VALUES (?, ?, ?, ?)"
    )
    .run(
      body.log_id || null,
      body.title || "",
      body.url || "",
      body.memo || ""
    );
  const row = db
    .prepare("SELECT * FROM refs WHERE id = ?")
    .get(info.lastInsertRowid) as RefRow;
  return NextResponse.json(row, { status: 201 });
}
