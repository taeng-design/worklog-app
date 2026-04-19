import { NextRequest, NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await initDb();
  await sql`DELETE FROM learnings WHERE id = ${params.id}`;
  return NextResponse.json({ ok: true });
}
