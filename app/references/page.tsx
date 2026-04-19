"use client";

import { useEffect, useState } from "react";

type Ref = {
  id: number;
  log_id: number | null;
  title: string | null;
  url: string | null;
  memo: string | null;
};

type Log = { id: number; date: string; title: string | null };

export default function ReferencesPage() {
  const [refs, setRefs] = useState<Ref[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [form, setForm] = useState({
    title: "",
    url: "",
    memo: "",
    log_id: "",
  });

  async function load() {
    const [r, l] = await Promise.all([
      fetch("/api/references"),
      fetch("/api/logs"),
    ]);
    setRefs(await r.json());
    setLogs(await l.json());
  }
  useEffect(() => {
    load();
  }, []);

  async function add() {
    if (!form.title && !form.url) return;
    const res = await fetch("/api/references", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        url: form.url,
        memo: form.memo,
        log_id: form.log_id ? Number(form.log_id) : null,
      }),
    });
    const row = await res.json();
    setRefs([row, ...refs]);
    setForm({ title: "", url: "", memo: "", log_id: "" });
  }

  async function remove(id: number) {
    await fetch(`/api/references/${id}`, { method: "DELETE" });
    setRefs(refs.filter((r) => r.id !== id));
  }

  const logTitle = (id: number | null) => {
    if (!id) return null;
    const l = logs.find((x) => x.id === id);
    return l ? `${l.date} · ${l.title || "(제목 없음)"}` : `#${id}`;
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">레퍼런스</h1>
        <p className="text-sm text-muted mt-1">
          참고자료와 URL을 수집합니다.
        </p>
      </header>

      <div className="card space-y-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <input
            className="input"
            placeholder="제목"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <input
            className="input"
            placeholder="URL"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
          />
        </div>
        <textarea
          className="textarea"
          rows={3}
          placeholder="메모"
          value={form.memo}
          onChange={(e) => setForm({ ...form, memo: e.target.value })}
        />
        <div className="flex gap-2">
          <select
            className="select flex-1"
            value={form.log_id}
            onChange={(e) => setForm({ ...form, log_id: e.target.value })}
          >
            <option value="">일지 연결 없음</option>
            {logs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.date} · {l.title || "(제목 없음)"}
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={add}>
            추가
          </button>
        </div>
      </div>

      {refs.length === 0 ? (
        <div className="card text-center">
          <p className="text-sm text-muted">
            수집된 레퍼런스가 없습니다.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {refs.map((r) => (
            <li key={r.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium">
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
                    <p className="text-sm text-muted mt-2 whitespace-pre-wrap">
                      {r.memo}
                    </p>
                  )}
                  {r.log_id && (
                    <div className="text-xs text-muted mt-2">
                      연결된 일지: {logTitle(r.log_id)}
                    </div>
                  )}
                </div>
                <button
                  className="btn btn-danger text-xs"
                  onClick={() => remove(r.id)}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
