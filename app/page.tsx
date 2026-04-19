import Link from "next/link";
import { getDb, todayStr, LogRow, TodoRow, RefRow } from "@/lib/db";

export const dynamic = "force-dynamic";

function getWeekRange() {
  const now = new Date();
  const day = now.getDay(); // 0=Sun
  const diffToMon = (day + 6) % 7;
  const mon = new Date(now);
  mon.setDate(now.getDate() - diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  return { from: fmt(mon), to: fmt(sun) };
}

export default function Home() {
  const db = getDb();
  const { from, to } = getWeekRange();
  const today = todayStr();

  const weekLogs = db
    .prepare(
      "SELECT * FROM logs WHERE date >= ? AND date <= ? ORDER BY date DESC"
    )
    .all(from, to) as LogRow[];

  const totalTodos = (db
    .prepare("SELECT COUNT(*) as c FROM todos")
    .get() as { c: number }).c;
  const doneTodos = (db
    .prepare("SELECT COUNT(*) as c FROM todos WHERE done = 1")
    .get() as { c: number }).c;
  const openTodos = totalTodos - doneTodos;

  const recentRefs = db
    .prepare("SELECT * FROM refs ORDER BY id DESC LIMIT 5")
    .all() as RefRow[];

  const upcoming = db
    .prepare(
      "SELECT * FROM todos WHERE done = 0 AND due_date IS NOT NULL AND due_date >= ? ORDER BY due_date ASC LIMIT 5"
    )
    .all(today) as TodoRow[];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">대시보드</h1>
        <p className="text-sm text-muted mt-1">
          오늘은 {today} 입니다. 이번 주 현황을 확인하세요.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="text-xs text-muted">이번 주 일지</div>
          <div className="text-3xl font-bold mt-2">{weekLogs.length}</div>
          <div className="text-xs text-muted mt-1">
            {from} ~ {to}
          </div>
        </div>
        <div className="card">
          <div className="text-xs text-muted">할일</div>
          <div className="text-3xl font-bold mt-2">
            <span className="text-success">{doneTodos}</span>
            <span className="text-muted text-xl"> / {totalTodos}</span>
          </div>
          <div className="text-xs text-muted mt-1">
            미완료 {openTodos}개
          </div>
        </div>
        <div className="card">
          <div className="text-xs text-muted">최근 레퍼런스</div>
          <div className="text-3xl font-bold mt-2">{recentRefs.length}</div>
          <div className="text-xs text-muted mt-1">수집된 참고자료</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">이번 주 일지</h2>
            <Link href="/logs" className="text-xs text-accent">
              전체 보기 →
            </Link>
          </div>
          {weekLogs.length === 0 ? (
            <p className="text-sm text-muted">
              이번 주에 작성된 일지가 없습니다.
            </p>
          ) : (
            <ul className="space-y-2">
              {weekLogs.slice(0, 5).map((l) => (
                <li key={l.id}>
                  <Link
                    href={`/logs/${l.id}`}
                    className="block p-3 rounded-lg hover:bg-surface-2 border border-border"
                  >
                    <div className="text-xs text-muted">{l.date}</div>
                    <div className="text-sm font-medium mt-1">
                      {l.title || "(제목 없음)"}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">다가오는 할일</h2>
            <Link href="/todos" className="text-xs text-accent">
              전체 보기 →
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">
              예정된 할일이 없습니다.
            </p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((t) => (
                <li
                  key={t.id}
                  className="p-3 rounded-lg border border-border"
                >
                  <div className="text-sm">{t.title}</div>
                  <div className="text-xs text-muted mt-1">
                    마감 {t.due_date}
                    {t.project ? ` · ${t.project}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">최근 레퍼런스</h2>
          <Link href="/references" className="text-xs text-accent">
            전체 보기 →
          </Link>
        </div>
        {recentRefs.length === 0 ? (
          <p className="text-sm text-muted">수집된 레퍼런스가 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {recentRefs.map((r) => (
              <li
                key={r.id}
                className="p-3 rounded-lg border border-border"
              >
                <div className="text-sm font-medium">
                  {r.title || "(제목 없음)"}
                </div>
                {r.url && (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-accent break-all"
                  >
                    {r.url}
                  </a>
                )}
                {r.memo && (
                  <div className="text-xs text-muted mt-1">{r.memo}</div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
