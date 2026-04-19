"use client";

import { useEffect, useRef, useState } from "react";

type Log = {
  id: number;
  date: string;
  title: string | null;
  content: string | null;
  focus_area: string | null;
  tags: string | null;
};

type Learning = {
  id: number;
  log_id: number | null;
  date: string;
  content: string;
  category: string;
  importance: number;
  apply_when: string | null;
};

type Slide = {
  index: number;
  type: "cover" | "log" | "learnings" | "closing";
  title: string;
  subtitle?: string;
  bullets: string[];
  date?: string;
  tags?: string[];
  learnings?: Learning[];
};

const CATEGORY_COLOR: Record<string, string> = {
  기술: "bg-blue-500/20 text-blue-400",
  도구: "bg-purple-500/20 text-purple-400",
  업무방식: "bg-green-500/20 text-green-400",
  인사이트: "bg-yellow-500/20 text-yellow-400",
  기타: "bg-gray-500/20 text-gray-400",
};

function buildSlides(logs: Log[], learnings: Learning[], presentTitle: string): Slide[] {
  const slides: Slide[] = [];

  // 표지
  const dates = logs.map((l) => l.date).sort();
  const dateRange = dates.length > 1 ? `${dates[0]} ~ ${dates[dates.length - 1]}` : dates[0] ?? "";
  slides.push({
    index: 0,
    type: "cover",
    title: presentTitle,
    subtitle: dateRange,
    bullets: [],
  });

  // 일지별 슬라이드
  logs.forEach((log) => {
    const logLearnings = learnings.filter((l) => l.log_id === log.id);
    const contentLines = (log.content || "")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && l !== "-" && l.length > 1)
      .slice(0, 5);

    slides.push({
      index: slides.length,
      type: "log",
      title: log.title || `${log.date} 업무일지`,
      subtitle: log.focus_area ?? undefined,
      date: log.date,
      bullets: contentLines.length > 0 ? contentLines : ["업무 내용을 확인하세요."],
      tags: log.tags ? (() => { try { return JSON.parse(log.tags!); } catch { return []; } })() : [],
      learnings: logLearnings,
    });
  });

  // 핵심 배움 요약 슬라이드 (★★★ 먼저, 나머지 보충)
  const topLearnings = [...learnings].sort((a, b) => b.importance - a.importance).slice(0, 8);
  if (topLearnings.length > 0) {
    slides.push({
      index: slides.length,
      type: "learnings",
      title: "💡 핵심 배움 요약",
      bullets: [],
      learnings: topLearnings,
    });
  }

  // 마무리
  slides.push({
    index: slides.length,
    type: "closing",
    title: "감사합니다",
    subtitle: presentTitle,
    bullets: [],
  });

  return slides;
}

export default function PresentationPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [presentTitle, setPresentTitle] = useState("주간 업무 보고");
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [exporting, setExporting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/logs").then((r) => r.json()).then(setLogs);
  }, []);

  function toggle(id: number) {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  }

  async function generate() {
    if (selected.size === 0) return;
    const selectedLogs = logs.filter((l) => selected.has(l.id));

    // 선택된 일지들의 배움 한번에 가져오기
    const learningsRes = await Promise.all(
      selectedLogs.map((l) => fetch(`/api/learnings?log_id=${l.id}`).then((r) => r.json()))
    );
    const allLearnings: Learning[] = learningsRes.flat();

    const built = buildSlides(selectedLogs, allLearnings, presentTitle);
    setSlides(built);
    setActiveSlide(0);
  }

  async function downloadPptx() {
    if (!slides) return;
    setExporting(true);
    try {
      const res = await fetch("/api/presentation/pptx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slides, fileName: presentTitle }),
      });
      if (!res.ok) throw new Error("PPTX 생성 실패");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${presentTitle}.pptx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  function printPdf() {
    window.print();
  }

  const currentSlide = slides?.[activeSlide];

  return (
    <>
      {/* 인쇄 전용 스타일 */}
      <style>{`
        @media print {
          body > * { display: none !important; }
          #print-slides { display: block !important; }
          .print-slide {
            width: 297mm; height: 167mm;
            page-break-after: always;
            display: flex !important;
            flex-direction: column;
            justify-content: center;
            padding: 40px 60px;
            background: #0f1117 !important;
            color: white;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .print-slide:last-child { page-break-after: avoid; }
        }
        #print-slides { display: none; }
      `}</style>

      {/* 인쇄용 숨겨진 div */}
      {slides && (
        <div id="print-slides" ref={printRef}>
          {slides.map((slide, i) => (
            <div key={i} className="print-slide" style={{ background: "#0f1117", color: "white", fontFamily: "sans-serif" }}>
              {slide.type === "cover" && (
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 42, fontWeight: 700, marginBottom: 16 }}>{slide.title}</div>
                  {slide.subtitle && <div style={{ fontSize: 18, color: "#8b90b0" }}>{slide.subtitle}</div>}
                  <div style={{ width: 80, height: 4, background: "#6c63ff", margin: "24px auto 0" }} />
                </div>
              )}
              {slide.type === "log" && (
                <div>
                  {slide.date && <div style={{ fontSize: 12, color: "#6c63ff", marginBottom: 6 }}>{slide.date}</div>}
                  <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>{slide.title}</div>
                  {slide.subtitle && <div style={{ fontSize: 14, color: "#6c63ff", marginBottom: 12 }}>🎯 {slide.subtitle}</div>}
                  <div style={{ borderTop: "1px solid #2e3250", paddingTop: 12, display: "flex", gap: 32 }}>
                    <div style={{ flex: 1 }}>
                      {slide.bullets.map((b, j) => <div key={j} style={{ fontSize: 14, color: "#e8eaf6", marginBottom: 6 }}>• {b}</div>)}
                    </div>
                    {slide.learnings && slide.learnings.length > 0 && (
                      <div style={{ width: 220, borderLeft: "1px solid #2e3250", paddingLeft: 16 }}>
                        <div style={{ fontSize: 12, color: "#43e97b", fontWeight: 700, marginBottom: 8 }}>💡 배움</div>
                        {slide.learnings.slice(0, 4).map((l, j) => (
                          <div key={j} style={{ fontSize: 11, color: "#8b90b0", marginBottom: 6 }}>
                            {"★".repeat(l.importance)} {l.content.slice(0, 55)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {slide.type === "learnings" && (
                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 16 }}>💡 핵심 배움 요약</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 32px" }}>
                    {(slide.learnings ?? []).slice(0, 8).map((l, j) => (
                      <div key={j} style={{ borderLeft: "3px solid #6c63ff", paddingLeft: 10 }}>
                        <div style={{ fontSize: 10, color: "#6c63ff" }}>{"★".repeat(l.importance)} {l.category}</div>
                        <div style={{ fontSize: 13, color: "#e8eaf6" }}>{l.content.slice(0, 70)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {slide.type === "closing" && (
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 48, fontWeight: 700, marginBottom: 12 }}>{slide.title}</div>
                  {slide.subtitle && <div style={{ fontSize: 16, color: "#8b90b0" }}>{slide.subtitle}</div>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 메인 UI */}
      <div className="space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">발표자료 생성</h1>
            <p className="text-sm text-muted mt-1">일지와 배움을 바탕으로 슬라이드를 자동 구성합니다.</p>
          </div>
        </header>

        <div className="card space-y-4">
          <div>
            <label className="label">발표 제목</label>
            <input className="input" value={presentTitle} onChange={(e) => setPresentTitle(e.target.value)} />
          </div>

          <div>
            <label className="label">일지 선택 ({selected.size}개 선택됨)</label>
            {logs.length === 0 ? (
              <p className="text-sm text-muted">작성된 일지가 없습니다.</p>
            ) : (
              <ul className="space-y-1 max-h-60 overflow-y-auto border border-border rounded-lg p-2">
                {logs.map((l) => (
                  <li key={l.id}>
                    <label className="flex items-center gap-3 p-2 rounded hover:bg-surface-2 cursor-pointer">
                      <input type="checkbox" checked={selected.has(l.id)} onChange={() => toggle(l.id)} className="accent-[#6c63ff]" />
                      <span className="text-xs text-muted w-24">{l.date}</span>
                      <span className="text-sm flex-1 truncate">{l.title || "(제목 없음)"}</span>
                      {l.focus_area && <span className="text-xs px-2 py-0.5 rounded bg-accent/10 text-accent">{l.focus_area}</span>}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button className="btn btn-primary" onClick={generate} disabled={selected.size === 0}>
            슬라이드 구성하기
          </button>
        </div>

        {slides && (
          <>
            {/* 미리보기 */}
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">미리보기</h2>
                  <p className="text-xs text-muted mt-0.5">{activeSlide + 1} / {slides.length} 슬라이드</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-ghost text-sm" onClick={printPdf}>🖨️ PDF 저장</button>
                  <button className="btn btn-primary text-sm" onClick={downloadPptx} disabled={exporting}>
                    {exporting ? "생성 중..." : "⬇️ PPTX 다운로드"}
                  </button>
                </div>
              </div>

              {/* 슬라이드 미리보기 박스 */}
              {currentSlide && (
                <div className="rounded-xl border border-border overflow-hidden" style={{ background: "#0f1117", aspectRatio: "16/9", position: "relative", padding: "5% 8%" }}>
                  {currentSlide.type === "cover" && (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <h2 className="text-3xl font-bold text-white mb-3">{currentSlide.title}</h2>
                      {currentSlide.subtitle && <p className="text-muted text-base">{currentSlide.subtitle}</p>}
                      <div className="w-16 h-1 bg-accent rounded-full mt-5" />
                    </div>
                  )}
                  {currentSlide.type === "log" && (
                    <div className="h-full flex flex-col">
                      {currentSlide.date && <div className="text-xs text-accent mb-1">{currentSlide.date}</div>}
                      <div className="text-xl font-bold text-white mb-1">{currentSlide.title}</div>
                      {currentSlide.subtitle && <div className="text-sm text-accent mb-2">🎯 {currentSlide.subtitle}</div>}
                      <div className="border-t border-border pt-3 flex gap-6 flex-1 min-h-0">
                        <div className="flex-1 space-y-1.5 overflow-hidden">
                          {currentSlide.bullets.map((b, j) => (
                            <div key={j} className="text-sm text-muted">• {b}</div>
                          ))}
                          {currentSlide.tags && currentSlide.tags.length > 0 && (
                            <div className="flex gap-1 flex-wrap mt-2">
                              {currentSlide.tags.map((t, j) => (
                                <span key={j} className="text-[11px] px-2 py-0.5 rounded bg-accent/10 text-accent">{t}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        {currentSlide.learnings && currentSlide.learnings.length > 0 && (
                          <div className="w-48 border-l border-border pl-4 space-y-2 overflow-hidden">
                            <div className="text-xs text-success font-semibold">💡 배움</div>
                            {currentSlide.learnings.slice(0, 4).map((l, j) => (
                              <div key={j} className="text-[11px] text-muted leading-snug">
                                <span className={`text-[10px] px-1 py-0.5 rounded mr-1 ${CATEGORY_COLOR[l.category] ?? CATEGORY_COLOR["기타"]}`}>{l.category}</span>
                                {l.content.slice(0, 50)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {currentSlide.type === "learnings" && (
                    <div className="h-full flex flex-col">
                      <div className="text-xl font-bold text-white mb-3">💡 핵심 배움 요약</div>
                      <div className="grid grid-cols-2 gap-3 flex-1 overflow-hidden">
                        {(currentSlide.learnings ?? []).slice(0, 6).map((l, j) => (
                          <div key={j} className="border-l-2 border-accent pl-3">
                            <div className="text-[10px] text-accent mb-0.5">{"★".repeat(l.importance)} · {l.category}</div>
                            <div className="text-xs text-white leading-snug">{l.content.slice(0, 70)}</div>
                            {l.apply_when && <div className="text-[10px] text-muted mt-0.5">📌 {l.apply_when}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {currentSlide.type === "closing" && (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <h2 className="text-4xl font-bold text-white mb-3">{currentSlide.title}</h2>
                      {currentSlide.subtitle && <p className="text-muted">{currentSlide.subtitle}</p>}
                    </div>
                  )}
                </div>
              )}

              {/* 슬라이드 네비게이션 */}
              <div className="flex items-center justify-between">
                <button className="btn btn-ghost" onClick={() => setActiveSlide(Math.max(0, activeSlide - 1))} disabled={activeSlide === 0}>← 이전</button>
                <div className="flex gap-1.5">
                  {slides.map((_, i) => (
                    <button key={i} onClick={() => setActiveSlide(i)}
                      className={`w-2 h-2 rounded-full transition-all ${i === activeSlide ? "bg-accent w-5" : "bg-border hover:bg-muted"}`} />
                  ))}
                </div>
                <button className="btn btn-ghost" onClick={() => setActiveSlide(Math.min(slides.length - 1, activeSlide + 1))} disabled={activeSlide === slides.length - 1}>다음 →</button>
              </div>

              {/* 슬라이드 썸네일 목록 */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {slides.map((slide, i) => (
                  <button key={i} onClick={() => setActiveSlide(i)}
                    className={`flex-shrink-0 w-32 h-18 rounded-lg border p-2 text-left transition-all ${i === activeSlide ? "border-accent bg-accent/10" : "border-border bg-surface hover:border-accent/40"}`}
                    style={{ height: "4.5rem" }}>
                    <div className="text-[9px] text-muted mb-0.5">{String(i + 1).padStart(2, "0")}</div>
                    <div className="text-[10px] font-semibold text-white truncate">{slide.title}</div>
                    {slide.type === "log" && slide.date && <div className="text-[9px] text-muted">{slide.date}</div>}
                  </button>
                ))}
              </div>

              {/* 안내 */}
              <div className="text-xs text-muted bg-surface-2 rounded-lg p-3">
                <strong className="text-white">PDF 저장</strong>: 🖨️ 버튼 클릭 → 프린터를 <strong className="text-white">"PDF로 저장"</strong> 선택 → 가로방향(A4/Letter) 권장<br />
                <strong className="text-white">PPTX</strong>: ⬇️ 버튼 클릭 → 파일 자동 다운로드 → PowerPoint/Keynote에서 열기
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
