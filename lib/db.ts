import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL!);

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS logs (
      id SERIAL PRIMARY KEY,
      date TEXT NOT NULL,
      title TEXT,
      content TEXT,
      tags TEXT,
      mood INTEGER DEFAULT 3,
      focus_area TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS refs (
      id SERIAL PRIMARY KEY,
      log_id INTEGER REFERENCES logs(id) ON DELETE SET NULL,
      title TEXT,
      url TEXT,
      memo TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS todos (
      id SERIAL PRIMARY KEY,
      log_id INTEGER REFERENCES logs(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      done INTEGER DEFAULT 0,
      due_date TEXT,
      project TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS presentations (
      id SERIAL PRIMARY KEY,
      title TEXT,
      content TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS learnings (
      id SERIAL PRIMARY KEY,
      log_id INTEGER REFERENCES logs(id) ON DELETE SET NULL,
      date TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT DEFAULT '기타',
      importance INTEGER DEFAULT 2,
      apply_when TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;
}

export function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export type LogRow = {
  id: number;
  date: string;
  title: string | null;
  content: string | null;
  tags: string | null;
  mood: number;
  focus_area: string | null;
  created_at: string;
};

export type RefRow = {
  id: number;
  log_id: number | null;
  title: string | null;
  url: string | null;
  memo: string | null;
  created_at: string;
};

export type TodoRow = {
  id: number;
  log_id: number | null;
  title: string;
  done: number;
  due_date: string | null;
  project: string | null;
  created_at: string;
};

export type PresentationRow = {
  id: number;
  title: string | null;
  content: string | null;
  created_at: string;
};

export type LearningRow = {
  id: number;
  log_id: number | null;
  date: string;
  content: string;
  category: string;
  importance: number;
  apply_when: string | null;
  created_at: string;
};
