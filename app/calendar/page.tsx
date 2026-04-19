"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Todo = {
  id: number;
  title: string;
  done: number;
  due_date: string | null;
  log_id: number | null;
};

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CalendarPage() {
  const router = useRouter();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [todos, setTodos] = useState<Todo[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/todos")
      .then((r) => r.json())
      .then(setTodos);
  }, []);

  const grid = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    const startDay = first.getDay();
    const days: (Date | null)[] = [];
    for (let i = 0; i < startDay; i++) days.push(null);
    for (let d = 1; d <= last.getDate(); d++)
      days.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (days.length % 7 !== 0) days.push(null);
    return days;
  }, [cursor]);

  const todosByDate = useMemo(() => {
    const m: Record<string, Todo[]> = {};
    todos.forEach((t) => {
      if (!t.due_date) return;
      if (!m[t.due_date]) m[t.due_date] = [];
      m[t.due_date].push(t);
    });
    return m;
  }, [todos]);

  async function toggleTodo(t: Todo) {
    const res = await fetch(`/api/todos/${t.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !t.done }),
    });
    const row = await res.json();
    setTodos(todos.map((x) => (x.id === t.id ? row : x)));
  }

  const today = ymd(new Date());
  const selectedTodos = selectedDate ? (todosByDate[selectedDate] || []) : [];

  // 이번 달 전체 통계
  const monthKey = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
  const monthTodos = todos.filter((t) => t.due_date?.startsWith(monthKey));
  const monthDone = monthTodos.filter((t) => t.done).length;

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">캘린더</h1>
          <p className="text-sm text-muted mt-1">마감일 기준 할일을 확인합니다.</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>←</button>
          <div className="text-lg font-semibold w-32 text-center">
            {cursor.getFullYear()}. {String(cursor.getMonth() + 1).padStart(2, "0")}
          </div>
          <button className="btn btn-ghost"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>→</button>
          <button className="btn btn-primary"
            onClick={() => { const n = new Date(); setCursor(new Date(n.getFullYear(), n.getMonth(), 1)); setSelectedDate(today); }}>
            오늘
          </button>
        </div>
      </header>

      {/* 이번 달 요약 */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center py-3">
          <div className="text-xs text-muted">이번 달 할일</div>
          <div className="text-2xl font-bold mt-1">{monthTodos.length}</div>
        </div>
        <div className="card text-center py-3">
          <div className="text-xs text-muted">완료</div>
          <div className="text-2xl font-bold mt-1 text-success">{monthDone}</div>
        </div>
        <div className="card text-center py-3">
          <div className="text-xs text-muted">미완료</div>
          <div className="text-2xl font-bold mt-1 text-accent">{monthTodos.length - monthDone}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 달력 */}
        <div className="lg:col-span-2 card">
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted mb-2">
            {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
              <div key={d} className="py-1 font-semibold">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {grid.map((d, i) => {
              if (!d) return <div key={i} className="min-h-20 rounded-lg bg-transparent" />;
              const key = ymd(d);
              const ts = todosByDate[key] || [];
              const isToday = key === today;
              const isSelected = key === selectedDate;
              const pendingTs = ts.filter((t) => !t.done);
              const doneTs = ts.filter((t) => t.done);

              return (
                <button
                  key={i}
                  onClick={() => setSelectedDate(key === selectedDate ? null : key)}
                  className={`min-h-20 rounded-lg p-2 text-left border transition-all ${
                    isSelected
                      ? "border-accent bg-accent/10 ring-1 ring-accent"
                      : isToday
                      ? "border-accent bg-surface-2"
                      : "border-border hover:border-accent/50 bg-surface"
                  }`}
                >
                  <div className={`text-xs font-semibold ${isToday ? "text-accent" : ""}`}>
                    {d.getDate()}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {pendingTs.slice(0, 2).map((t) => (
                      <div key={t.id}
                        className="text-[10px] truncate px-1 py-0.5 rounded bg-accent/20 text-accent">
                        ☐ {t.title}
                      </div>
                    ))}
                    {doneTs.slice(0, 1).map((t) => (
                      <div key={t.id}
                        className="text-[10px] truncate px-1 py-0.5 rounded bg-success/10 text-success line-through">
                        ☑ {t.title}
                      </div>
                    ))}
                    {ts.length > 3 && (
                      <div className="text-[10px] text-muted">+{ts.length - 3}개 더</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 선택된 날짜 할일 상세 */}
        <div className="card flex flex-col gap-3">
          {selectedDate ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{selectedDate}</h2>
                <span className="text-xs text-muted">{selectedTodos.length}개</span>
              </div>
              {selectedTodos.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                  <div className="text-3xl mb-2">🎉</div>
                  <p className="text-sm text-muted">이 날 마감 할일이 없어요!</p>
                </div>
              ) : (
                <ul className="space-y-2 flex-1">
                  {selectedTodos.map((t) => (
                    <li key={t.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-colors ${
                        t.done ? "border-border opacity-60" : "border-border hover:border-accent/40"
                      }`}
                    >
                      <input type="checkbox" checked={!!t.done}
                        onChange={() => toggleTodo(t)}
                        className="mt-0.5 accent-[#6c63ff] cursor-pointer" />
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm ${t.done ? "line-through text-muted" : ""}`}>
                          {t.title}
                        </div>
                        {t.log_id && (
                          <button
                            className="text-[11px] text-accent mt-0.5 hover:underline"
                            onClick={() => router.push(`/logs/${t.log_id}`)}
                          >
                            → 연결된 일지 보기
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <div className="text-3xl mb-2">📅</div>
              <p className="text-sm text-muted">날짜를 클릭하면<br />그날의 할일을 확인합니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
