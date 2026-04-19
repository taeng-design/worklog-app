import { NextRequest, NextResponse } from "next/server";
import PptxGenJS from "pptxgenjs";

export const dynamic = "force-dynamic";

type Slide = {
  index: number;
  type: "cover" | "log" | "learnings" | "closing";
  title: string;
  subtitle?: string;
  bullets: string[];
  date?: string;
  tags?: string[];
  learnings?: Array<{
    content: string;
    category: string;
    importance: number;
    apply_when?: string | null;
  }>;
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const slides: Slide[] = body.slides ?? [];
  const fileName: string = body.fileName ?? "발표자료";

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";

  slides.forEach((slide) => {
    const s = pptx.addSlide();
    s.background = { color: "0f1117" };

    if (slide.type === "cover") {
      s.addText(slide.title, {
        x: 1, y: 2.2, w: 8, h: 1.2,
        fontSize: 36, bold: true, color: "FFFFFF", align: "center",
      });
      if (slide.subtitle) {
        s.addText(slide.subtitle, {
          x: 1, y: 3.6, w: 8, h: 0.6,
          fontSize: 18, color: "8b90b0", align: "center",
        });
      }
      s.addShape(pptx.ShapeType.rect, {
        x: 3.5, y: 4.4, w: 3, h: 0.05,
        fill: { color: "6c63ff" }, line: { color: "6c63ff" },
      });
    } else if (slide.type === "log") {
      if (slide.date) {
        s.addText(slide.date, { x: 0.5, y: 0.3, w: 2, h: 0.3, fontSize: 10, color: "6c63ff" });
      }
      s.addText(slide.title, { x: 0.5, y: 0.7, w: 9, h: 0.8, fontSize: 24, bold: true, color: "FFFFFF" });
      if (slide.subtitle) {
        s.addText(`🎯 ${slide.subtitle}`, { x: 0.5, y: 1.5, w: 9, h: 0.4, fontSize: 13, color: "6c63ff" });
      }
      s.addShape(pptx.ShapeType.rect, {
        x: 0.5, y: 2.0, w: 9, h: 0.02,
        fill: { color: "2e3250" }, line: { color: "2e3250" },
      });
      if (slide.bullets.length > 0) {
        const bulletText = slide.bullets.map((b) => ({
          text: `• ${b}`,
          options: { bullet: false, fontSize: 13, color: "e8eaf6", breakLine: true } as const,
        }));
        s.addText(bulletText, { x: 0.5, y: 2.1, w: 5.5, h: 3, valign: "top" });
      }
      if (slide.learnings && slide.learnings.length > 0) {
        s.addText("💡 배움", { x: 6.3, y: 2.1, w: 3.2, h: 0.4, fontSize: 11, bold: true, color: "43e97b" });
        const learnText = slide.learnings.slice(0, 4).map((l) => ({
          text: `${"★".repeat(l.importance)} ${l.content.slice(0, 60)}`,
          options: { fontSize: 11, color: "8b90b0", breakLine: true } as const,
        }));
        s.addText(learnText, { x: 6.3, y: 2.5, w: 3.2, h: 2.5, valign: "top" });
      }
    } else if (slide.type === "learnings") {
      s.addText("💡 핵심 배움 요약", { x: 0.5, y: 0.3, w: 9, h: 0.8, fontSize: 28, bold: true, color: "FFFFFF" });
      s.addShape(pptx.ShapeType.rect, {
        x: 0.5, y: 1.2, w: 9, h: 0.02,
        fill: { color: "2e3250" }, line: { color: "2e3250" },
      });
      (slide.learnings ?? []).slice(0, 8).forEach((l, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 0.5 + col * 4.8;
        const y = 1.4 + row * 1.1;
        s.addText(`${"★".repeat(l.importance)}  [${l.category}]`, { x, y, w: 4.5, h: 0.3, fontSize: 10, color: "6c63ff" });
        s.addText(l.content.slice(0, 80), { x, y: y + 0.3, w: 4.5, h: 0.6, fontSize: 12, color: "e8eaf6" });
      });
    } else if (slide.type === "closing") {
      s.addText(slide.title, { x: 1, y: 2.0, w: 8, h: 1.2, fontSize: 40, bold: true, color: "FFFFFF", align: "center" });
      if (slide.subtitle) {
        s.addText(slide.subtitle, { x: 1, y: 3.4, w: 8, h: 0.6, fontSize: 16, color: "8b90b0", align: "center" });
      }
    }
  });

  // ArrayBuffer로 반환
  const buf = (await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer;

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}.pptx"`,
    },
  });
}
