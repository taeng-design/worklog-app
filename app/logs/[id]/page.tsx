"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Log = {
  id: number;
  date: string;
  title: string | null;
  content: string | null;
  tags: string | null;
  mood: number;
  focus_area: string | null;
};

type Ref = {
  id: number;
  log_id: number | null;
  title: string | null;
  url: string | null;
  memo: string | null;
};

type Todo = {
  id: number;
  log_id: number | null;
  title: string;
  done: number;
  due_date: string | null;
  project: string | null;
};

type Learning = {
  id: number;
  log_id: number | null;
  date: string;
  content: string;
  category: string;
  importance: number;
  apply_when: string | null;
  created_at: string;
};

const MOOD_EMOJI = ["", "😞", "😕", "😐", "🙂", "😄"];

const CATEGORIES = ["기술", "도구", "업무방식", "인사이트", "기타"] as const;

const CATEGORY_COLOR: Record<string, string> = {
  기술: "bg-blue-500/20 text-blue-400",
  도구: "bg-purple-500/20 text-purple-400",
  업무방식: "bg-green-500/20 text-green-400",
  인사이트: "bg-yellow-500/20 text-yellow-400",
  기타: "bg-gray-500/20 text-gray-400",
};

const CATEGORY_BORDER: Record<string, string> = {
  기술: "border-l-blue-400",
  도구: "border-l-purple-400",
  업무방식: "border-l-green-400",
  인사이트: "border-l-yellow-400",
  기타: "border-l-gray-400",
};

function importanceStars(n: number): string {
  return "★".repeat(Math.max(1, Math.min(3, n)));
}

export default function LogDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [log, setLog] = useState<Log | null>(null);
  const [refs, setRefs] = useState<Ref[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [learnings, setLearnings] = useState<Learning[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [tagsInput, setTagsInput] = useState("");

  const [newRef, setNewRef] = useState({ title: "", url: "", memo: "" });
  const [newTodo, setNewTodo] = useState({ title: "", due_date: "" });
  const [addingTodo, setAddingTodo] = useState(false);
  const [newLearning, setNewLearning] = useState<{
    content: string;
    category: string;
    importance: number;
    apply_when: string;
  }>({ content: "", category: "기타", importance: 2, apply_when: "" });

  async function load() {
    const [lRes, rRes, tRes, learnRes] = await Promise.all([
      fetch(`/api/logs/${params.id}`),
      fetch(`/api/references?log_id=${params.id}`),
      fetch(`/api/todos?log_id=${params.id}`),
      fetch(`/api/learnings?log_id=${params.id}`),
    ]);
    if (!lRes.ok) {
      router.push("/logs");
      return;
    }
    const l: Log = await lRes.json();
    setLog(l);
    let tags: string[] = [];
    try { tags = JSON.parse(l.tags || "[]"); } catch {}
    setTagsInput(tags.join(", "));
    setRefs(await rRes.json());
    setTodos(await tRes.json());
    setLearnings(await learnRes.json());
  }

  useEffect(() => { load(); }, [params.id]);

  async function save() {
    if (!log) return;
    setSaving(true);
    const tags = tagsInput.split(",").map((s) => s.trim()).filter(Boolean);
    await fetch(`/api/logs/${log.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: log.date, title: log.title, content: log.content, tags, mood: log.mood, focus_area: log.focus_area }),
    });
    setSaving(false);
    setSavedAt(new Date().toLocaleTimeString("ko-KR"));
  }

  async function remove() {
    if (!log) return;
    if (!confirm("이 일지를 삭제할까요?")) return;
    await fetch(`/api/logs/${log.id}`, { method: "DELETE" });
    router.push("/logs");
  }

  async function addRef() {
    if (!newRef.title && !newRef.url) return;
    const res = await fetch("/api/references", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newRef, log_id: Number(params.id) }),
    });
    const row = await res.json();
    setRefs([row, ...refs]);
    setNewRef({ title: "", url: "", memo: "" });
  }

  async function delRef(id: number) {
    await fetch(`/api/references/${id}`, { method: "DELETE" });
    setRefs(refs.filter((r) => r.id !== id));
  }

  async function addTodo() {
    if (!newTodo.title.trim()) return;
    const res = await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTodo.title, due_date: newTodo.due_date || null, log_id: Number(params.id) }),
    });
    const row = await res.json();
    setTodos([...todos, row]);
    setNewTodo({ title: "", due_date: "" });
    setAddingTodo(false);
  }

  async function toggleTodo(t: Todo) {
    const res = await fetch(`/api/todos/${t.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !t.done }),
    });
    const row = await res.json();
    setTodos(todos.map((x) => (x.id === t.id ? row : x)));
  }

  async function delTodo(id: number) {
    await fetch(`/api/todos/${id}`, { method: "DELETE" });
    setTodos(todos.filter((t) => t.id !== id));
  }

  async function addLearning() {
    if (!newLearning.content.trim() || !log) return;
    const res = await fetch("/api/learnings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: newLearning.content,
        category: newLearning.category,
        importance: newLearning.importance,
        apply_when: newLearning.apply_when || null,
        log_id: Number(params.id),
        date: log.date,
      }),
    });
    const row = await res.json();
    setLearnings([row, ...learnings]);
    setNewLearning({ content: "", category: "기타", importance: 2, apply_when: "" });
  }

  async function delLearning(id: number) {
    await fetch(`/api/learnings/${id}`, { method: "DELETE" });
    setLearnings(learnings.filter((l) => l.id !== id));
  }

  const doneCnt = todos.filter((t) => t.done).length;

  if (!log) return <p className="text-sm text-muted p-8">불러오는 중...</p>;

  return (
    <div className="space-y-5">
      {/* 헤더 */}
      <header className="flex items-center justify-between">
        <div>
          <Link href="/logs" className="text-xs text-accent">← 일지 목록</Link>
          <h1 className="text-2xl font-bold mt-1">업무일지</h1>
        </div>
        <div className="flex items-center gap-2">
          {savedAt && <span className="text-xs text-muted">저장됨 {savedAt}</span>}
          <button className="btn btn-ghost" onClick={save} disabled={saving}>
            {saving ? "저장 중..." : "저장"}
          </button>
          <button className="btn btn-danger" onClick={remove}>삭제</button>
        </div>
      </header>

      {/* 메타 정보 */}
      <div className="card">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="label">날짜</label>
            <input type="date" className="input" value={log.date}
              onChange={(e) => setLog({ ...log, date: e.target.value })} />
          </div>
          <div>
            <label className="label">집중 주제</label>
            <input className="input" placeholder="예: API 리팩토링"
              value={log.focus_area || ""}
              onChange={(e) => setLog({ ...log, focus_area: e.target.value })} />
          </div>
          <div>
            <label className="label">태그</label>
            <input className="input" placeholder="회의, 기획, 리서치"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)} />
          </div>
          <div>
            <label className="label">기분 {MOOD_EMOJI[log.mood]}</label>
            <input type="range" min={1} max={5} value={log.mood}
              onChange={(e) => setLog({ ...log, mood: Number(e.target.value) })}
              className="w-full mt-2" />
          </div>
        </div>
      </div>

      {/* 제목 */}
      <div className="card py-3">
        <input className="input text-lg font-semibold border-none bg-transparent px-0 focus:ring-0"
          placeholder="일지 제목을 입력하세요"
          value={log.title || ""}
          onChange={(e) => setLog({ ...log, title: e.target.value })} />
      </div>

      {/* 핵심: 내용 + 할일 나란히 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* 업무 내용 (넓게) */}
        <div className="lg:col-span-3 card space-y-2">
          <label className="label">업무 내용</label>
          <textarea className="textarea" rows={18}
            placeholder="오늘 한 일, 회의 내용, 메모 등을 자유롭게 적으세요..."
            value={log.content || ""}
            onChange={(e) => setLog({ ...log, content: e.target.value })} />
        </div>

        {/* 할일 (오른쪽 붙어있음) */}
        <div className="lg:col-span-2 card flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">할일</h2>
              {todos.length > 0 && (
                <p className="text-xs text-muted mt-0.5">
                  {doneCnt}/{todos.length} 완료
                </p>
              )}
            </div>
            <button
              className="btn btn-primary text-xs py-1 px-3"
              onClick={() => setAddingTodo(true)}
            >
              + 추가
            </button>
          </div>

          {/* 새 할일 입력 폼 (인라인) */}
          {addingTodo && (
            <div className="border border-accent/40 rounded-lg p-3 space-y-2 bg-surface-2">
              <input className="input text-sm" placeholder="할일 제목"
                autoFocus
                value={newTodo.title}
                onChange={(e) => setNewTodo({ ...newTodo, title: e.target.value })}
                onKeyDown={(e) => { if (e.key === "Enter") addTodo(); if (e.key === "Escape") setAddingTodo(false); }}
              />
              <div className="flex gap-2">
                <input type="date" className="input text-sm flex-1"
                  value={newTodo.due_date}
                  onChange={(e) => setNewTodo({ ...newTodo, due_date: e.target.value })} />
                <button className="btn btn-primary text-xs" onClick={addTodo}>확인</button>
                <button className="btn btn-ghost text-xs" onClick={() => setAddingTodo(false)}>취소</button>
              </div>
            </div>
          )}

          {/* 할일 목록 */}
          {todos.length === 0 && !addingTodo ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <div className="text-3xl mb-2">✅</div>
              <p className="text-sm text-muted">이 일지에 연결된 할일이 없습니다.</p>
              <button className="mt-3 text-xs text-accent underline" onClick={() => setAddingTodo(true)}>
                + 할일 추가하기
              </button>
            </div>
          ) : (
            <ul className="space-y-1.5 overflow-y-auto flex-1">
              {todos.map((t) => (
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
                    {t.due_date && (
                      <div className={`text-[11px] mt-0.5 ${
                        !t.done && t.due_date < new Date().toISOString().slice(0,10)
                          ? "text-red-400"
                          : "text-muted"
                      }`}>
                        📅 {t.due_date}
                      </div>
                    )}
                  </div>
                  <button className="text-muted hover:text-red-400 text-xs transition-colors"
                    onClick={() => delTodo(t.id)}>✕</button>
                </li>
              ))}
            </ul>
          )}

          {/* 진행률 바 */}
          {todos.length > 0 && (
            <div className="mt-auto pt-2 border-t border-border">
              <div className="flex justify-between text-xs text-muted mb-1">
                <span>진행률</span>
                <span>{Math.round((doneCnt / todos.length) * 100)}%</span>
              </div>
              <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-300"
                  style={{ width: `${(doneCnt / todos.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 오늘의 배움 */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">💡 오늘의 배움</h2>
          <span className="text-xs text-muted">{learnings.length}개</span>
        </div>

        {/* 새 배움 입력 폼 */}
        <div className="border border-border rounded-lg p-3 space-y-2 bg-surface-2 mb-4">
          <textarea
            className="textarea text-sm"
            rows={2}
            placeholder="오늘 배운 내용을 적어보세요..."
            value={newLearning.content}
            onChange={(e) =>
              setNewLearning({ ...newLearning, content: e.target.value })
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <select
              className="input text-sm"
              value={newLearning.category}
              onChange={(e) =>
                setNewLearning({ ...newLearning, category: e.target.value })
              }
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              className="input text-sm"
              value={newLearning.importance}
              onChange={(e) =>
                setNewLearning({
                  ...newLearning,
                  importance: Number(e.target.value),
                })
              }
            >
              <option value={1}>★</option>
              <option value={2}>★★</option>
              <option value={3}>★★★</option>
            </select>
            <input
              className="input text-sm md:col-span-1"
              placeholder="예: 다음 발표 준비 시"
              value={newLearning.apply_when}
              onChange={(e) =>
                setNewLearning({ ...newLearning, apply_when: e.target.value })
              }
            />
            <button className="btn btn-primary text-sm" onClick={addLearning}>
              + 추가
            </button>
          </div>
        </div>

        {/* 배움 목록 */}
        {learnings.length === 0 ? (
          <p className="text-sm text-muted">아직 등록된 배움이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {learnings.map((l) => (
              <li
                key={l.id}
                className={`p-3 rounded-lg border border-border border-l-4 ${
                  CATEGORY_BORDER[l.category] || CATEGORY_BORDER["기타"]
                } flex items-start justify-between gap-3`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        CATEGORY_COLOR[l.category] || CATEGORY_COLOR["기타"]
                      }`}
                    >
                      {l.category}
                    </span>
                    <span
                      className={`text-xs ${
                        l.importance >= 3 ? "text-yellow-400" : "text-muted"
                      }`}
                    >
                      {importanceStars(l.importance)}
                    </span>
                  </div>
                  <div className="text-sm whitespace-pre-wrap">{l.content}</div>
                  {l.apply_when && (
                    <div className="text-xs text-muted mt-1">
                      📌 {l.apply_when}
                    </div>
                  )}
                </div>
                <button
                  className="text-muted hover:text-red-400 text-xs transition-colors"
                  onClick={() => delLearning(l.id)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 레퍼런스 */}
      <div className="card">
        <h2 className="font-semibold mb-3">레퍼런스</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-4">
          <input className="input text-sm" placeholder="제목"
            value={newRef.title}
            onChange={(e) => setNewRef({ ...newRef, title: e.target.value })} />
          <input className="input text-sm" placeholder="URL (선택)"
            value={newRef.url}
            onChange={(e) => setNewRef({ ...newRef, url: e.target.value })} />
          <div className="flex gap-2">
            <input className="input text-sm flex-1" placeholder="메모"
              value={newRef.memo}
              onChange={(e) => setNewRef({ ...newRef, memo: e.target.value })} />
            <button className="btn btn-primary" onClick={addRef}>+</button>
          </div>
        </div>
        {refs.length === 0 ? (
          <p className="text-sm text-muted">연결된 레퍼런스가 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {refs.map((r) => (
              <li key={r.id} className="p-3 rounded-lg border border-border flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{r.title || "(제목 없음)"}</div>
                  {r.url && (
                    <a href={r.url} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-accent break-all">{r.url}</a>
                  )}
                  {r.memo && <div className="text-xs text-muted mt-1">{r.memo}</div>}
                </div>
                <button className="text-muted hover:text-red-400 text-xs transition-colors"
                  onClick={() => delRef(r.id)}>✕</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
