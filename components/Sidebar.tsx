"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "대시보드", icon: "◆" },
  { href: "/logs", label: "업무일지", icon: "✎" },
  { href: "/todos", label: "할일", icon: "☑" },
  { href: "/calendar", label: "캘린더", icon: "▦" },
  { href: "/references", label: "레퍼런스", icon: "⚲" },
  { href: "/learnings", label: "배움 모음", icon: "💡" },
  { href: "/presentation", label: "발표자료", icon: "▶" },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-60 shrink-0 border-r border-border bg-surface h-screen sticky top-0 flex flex-col">
      <div className="p-5 border-b border-border">
        <div className="text-lg font-bold text-white">업무일지</div>
        <div className="text-xs text-muted mt-1">Daily Worklog</div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {nav.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-surface-2 hover:text-white"
              }`}
            >
              <span className="w-5 text-center">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border text-xs text-muted">
        v0.1.0 · Local
      </div>
    </aside>
  );
}
