"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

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

const CATEGORIES = ["전체", "기술", "도구", "업무방식", "인사이트", "기타"] as const;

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

export default function LearningsPage() {
  const [items, setItems] = useState<Learning[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("전체");
  const [onlyTopImportance, setOnlyTopImportance] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const res = await fetch("/api/learnings");
      setItems(await res.json());
      setLoading(false);
    })();
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthCount = items.filter((l) => l.date.startsWith(ym)).length;
    const topCount = items.filter((l) => l.importance >= 3).length;
    return { total: items.length, month: monthCount, top: topCount };
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((l) => {
      if (category !== "전체" && l.category !== category) return false;
      if (onlyTopImportance && l.importance < 3) return false;
      return true;
    });
  }, [items, category, onlyTopImportance]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">💡 배움 모음</h1>
        <p className="text-xs text-muted mt-1">
          업무를 통해 쌓인 배움을 한곳에서 살펴보세요.
        </p>
      </header>

      {/* 통계 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="card">
          <div className="text-xs text-muted">전체</div>
          <div className="text-2xl font-bold mt-1">{stats.total}</div>
        </div>
        <div className="card">
          <div className="text-xs text-muted">이번 달</div>
          <div className="text-2xl font-bold mt-1">{stats.month}</div>
        </div>
        <div className="card">
          <div className="text-xs text-muted">★★★ 중요도</div>
          <div className="text-2xl font-bold mt-1 text-yellow-400">
            {stats.top}
          </div>
        </div>
      </div>

      {/* 필터 */}
      <div className="card flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                category === c
                  ? "bg-accent text-white border-accent"
                  : "border-border text-muted hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setOnlyTopImportance(false)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              !onlyTopImportance
                ? "bg-accent text-white border-accent"
                : "border-border text-muted hover:text-white"
            }`}
          >
            전체
          </button>
          <button
            onClick={() => setOnlyTopImportance(true)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              onlyTopImportance
                ? "bg-yellow-500/30 text-yellow-300 border-yellow-400"
                : "border-border text-muted hover:text-white"
            }`}
          >
            ★★★ 만
          </button>
        </div>
      </div>

      {/* 카드 목록 */}
      {loading ? (
        <p className="text-sm text-muted">불러오는 중...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted">조건에 맞는 배움이 없습니다.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((l) => (
            <div
              key={l.id}
              className={`card border-l-4 ${
                CATEGORY_BORDER[l.category] || CATEGORY_BORDER["기타"]
              }`}
            >
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="text-xs text-muted">{l.date}</span>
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
              <div className="text-sm font-semibold whitespace-pre-wrap">
                {l.content}
              </div>
              {l.apply_when && (
                <div className="text-xs text-muted mt-2">
                  📌 {l.apply_when}
                </div>
              )}
              {l.log_id && (
                <div className="mt-3">
                  <Link
                    href={`/logs/${l.log_id}`}
                    className="text-xs text-accent hover:underline"
                  >
                    → 연결된 일지
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
