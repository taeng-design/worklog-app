"use client";

import { useEffect, useState } from "react";

type Todo = {
  id: number;
  log_id: number | null;
  title: string;
  done: number;
  due_date: string | null;
  project: string | null;
};

export default function TodosPage() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [form, setForm] = useState({ title: "", due_date: "", project: "" });

  async function load() {
    const res = await fetch("/api/todos");
    setTodos(await res.json());
  }
  useEffect(() => {
    load();
  }, []);

  async function add() {
    if (!form.title.trim()) return;
    const res = await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        due_date: form.due_date || null,
        project: form.project || null,
      }),
    });
    const row = await res.json();
    setTodos([row, ...todos]);
    setForm({ title: "", due_date: "", project: "" });
  }

  async function toggle(t: Todo) {
    const res = await fetch(`/api/todos/${t.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !t.done }),
    });
    const row = await res.json();
    setTodos(todos.map((x) => (x.id === t.id ? row : x)));
  }

  async function remove(id: number) {
    await fetch(`/api/todos/${id}`, { method: "DELETE" });
    setTodos(todos.filter((t) => t.id !== id));
  }

  const filtered = todos.filter((t) =>
    filter === "all" ? true : filter === "open" ? !t.done : !!t.done
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">할일 & 계획</h1>
        <p className="text-sm text-muted mt-1">
          처리할 업무와 마감일을 관리합니다.
        </p>
      </header>

      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <input
            className="input md:col-span-2"
            placeholder="할일 제목"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <input
            type="date"
            className="input"
            value={form.due_date}
            onChange={(e) => setForm({ ...form, due_date: e.target.value })}
          />
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="프로젝트"
              value={form.project}
              onChange={(e) =>
                setForm({ ...form, project: e.target.value })
              }
            />
            <button className="btn btn-primary" onClick={add}>
              추가
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        {(["all", "open", "done"] as const).map((f) => (
          <button
            key={f}
            className={`btn ${filter === f ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "전체" : f === "open" ? "미완료" : "완료"}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center">
          <p className="text-sm text-muted">표시할 할일이 없습니다.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {filtered.map((t) => (
            <li
              key={t.id}
              className="card flex items-center gap-3 py-3"
            >
              <input
                type="checkbox"
                checked={!!t.done}
                onChange={() => toggle(t)}
                className="w-4 h-4"
              />
              <div className="flex-1 min-w-0">
                <div
                  className={`${
                    t.done ? "line-through text-muted" : ""
                  }`}
                >
                  {t.title}
                </div>
                <div className="text-xs text-muted mt-1 flex gap-2">
                  {t.due_date && <span>마감 {t.due_date}</span>}
                  {t.project && <span className="tag">{t.project}</span>}
                </div>
              </div>
              <button
                className="btn btn-danger text-xs"
                onClick={() => remove(t.id)}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
