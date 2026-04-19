"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Log = {
  id: number;
  date: string;
  title: string | null;
  content: string | null;
  tags: string | null;
  mood: number;
  focus_area: string | null;
};

export default function LogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  async function load() {
    setLoading(true);
    const res = await fetch("/api/logs");
    setLogs(await res.json());
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function createToday() {
    const today = new Date().toISOString().slice(0, 10);
    const existing = await fetch(`/api/logs?date=${today}`).then((r) =>
      r.json()
    );
    if (Array.isArray(existing) && existing.length > 0) {
      router.push(`/logs/${existing[0].id}`);
      return;
    }
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: today,
        title: `${today} 업무일지`,
        content: "",
        tags: [],
        mood: 3,
        focus_area: "",
      }),
    });
    const row = await res.json();
    router.push(`/logs/${row.id}`);
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">업무일지</h1>
          <p className="text-sm text-muted mt-1">날짜별 업무 기록을 관리합니다.</p>
        </div>
        <button className="btn btn-primary" onClick={createToday}>
          + 오늘 일지
        </button>
      </header>

      {loading ? (
        <p className="text-sm text-muted">불러오는 중...</p>
      ) : logs.length === 0 ? (
        <div className="card text-center">
          <p className="text-sm text-muted">작성된 일지가 없습니다.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {logs.map((l) => {
            let tags: string[] = [];
            try {
              tags = JSON.parse(l.tags || "[]");
            } catch {}
            return (
              <li key={l.id}>
                <Link
                  href={`/logs/${l.id}`}
                  className="block card hover:border-accent transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs text-muted">{l.date}</div>
                      <div className="font-semibold mt-1">
                        {l.title || "(제목 없음)"}
                      </div>
                      {l.focus_area && (
                        <div className="text-xs text-muted mt-1">
                          집중주제: {l.focus_area}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted">기분</div>
                      <div className="text-lg">{"★".repeat(l.mood)}</div>
                    </div>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex gap-1 mt-3 flex-wrap">
                      {tags.map((t, i) => (
                        <span key={i} className="tag">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
