import { NextRequest, NextResponse } from "next/server";
import { getDb, LogRow, PresentationRow } from "@/lib/db";
import Anthropic from "@anthropic-ai/sdk";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM presentations ORDER BY id DESC")
    .all() as PresentationRow[];
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = await req.json().catch(() => ({}));
  const logIds: number[] = Array.isArray(body.log_ids) ? body.log_ids : [];
  const userTitle: string = body.title || "업무 발표자료";

  if (logIds.length === 0) {
    return NextResponse.json(
      { error: "log_ids required" },
      { status: 400 }
    );
  }

  const placeholders = logIds.map(() => "?").join(",");
  const logs = db
    .prepare(
      `SELECT * FROM logs WHERE id IN (${placeholders}) ORDER BY date ASC`
    )
    .all(...logIds) as LogRow[];

  if (logs.length === 0) {
    return NextResponse.json({ error: "no logs found" }, { status: 404 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "ANTHROPIC_API_KEY가 설정되지 않았습니다. .env 파일에 키를 추가하세요.",
      },
      { status: 400 }
    );
  }

  const client = new Anthropic({ apiKey });

  const logsText = logs
    .map(
      (l) =>
        `[${l.date}] ${l.title || "(제목 없음)"}\n집중주제: ${
          l.focus_area || "-"
        }\n태그: ${l.tags || "[]"}\n---\n${l.content || ""}\n`
    )
    .join("\n====\n");

  const prompt = `다음은 여러 날짜의 업무일지입니다. 이를 기반으로 발표자료 슬라이드 구조를 만들어주세요.

${logsText}

요구사항:
- 5~8개의 슬라이드로 구성
- 각 슬라이드는 title(제목), bullets(핵심 불릿 3~5개), notes(발표자 메모) 필드를 가져야 함
- 첫 슬라이드는 표지, 마지막 슬라이드는 요약/다음 액션
- 한국어로 작성
- 반드시 아래 JSON 스키마로만 응답 (다른 텍스트 금지)

{
  "title": "발표 제목",
  "summary": "전체 요약 한두 문장",
  "slides": [
    { "title": "슬라이드 제목", "bullets": ["..."], "notes": "..." }
  ]
}`;

  let parsed: { title: string; summary: string; slides: unknown[] };
  try {
    const resp = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 4000,
      messages: [{ role: "user", content: prompt }],
    });
    const textBlock = resp.content.find((b) => b.type === "text");
    const text = textBlock && textBlock.type === "text" ? textBlock.text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("no JSON in response");
    parsed = JSON.parse(jsonMatch[0]);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json(
      { error: `Claude API 호출 실패: ${msg}` },
      { status: 500 }
    );
  }

  const finalTitle = parsed.title || userTitle;
  const info = db
    .prepare("INSERT INTO presentations (title, content) VALUES (?, ?)")
    .run(finalTitle, JSON.stringify(parsed));
  const row = db
    .prepare("SELECT * FROM presentations WHERE id = ?")
    .get(info.lastInsertRowid) as PresentationRow;
  return NextResponse.json(row, { status: 201 });
}
