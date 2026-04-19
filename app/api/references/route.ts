import { NextRequest, NextResponse } from "next/server";
import { sql, initDb, RefRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await initDb();
  const logId = req.nextUrl.searchParams.get("log_id");
  let rows: RefRow[];
  if (logId) {
    rows = await sql`SELECT * FROM refs WHERE log_id = ${logId} ORDER BY id DESC` as RefRow[];
  } else {
    rows = await sql`SELECT * FROM refs ORDER BY id DESC` as RefRow[];
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  await initDb();
  const body = await req.json().catch(() => ({}));
  const inserted = await sql`
    INSERT INTO refs (log_id, title, url, memo)
    VALUES (${body.log_id || null}, ${body.title || ""}, ${body.url || ""}, ${body.memo || ""})
    RETURNING *
  ` as RefRow[];
  return NextResponse.json(inserted[0], { status: 201 });
}
