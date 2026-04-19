import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  const dbPath = path.join(dataDir, "worklog.db");
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      title TEXT,
      content TEXT,
      tags TEXT,
      mood INTEGER DEFAULT 3,
      focus_area TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS refs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      log_id INTEGER REFERENCES logs(id) ON DELETE SET NULL,
      title TEXT,
      url TEXT,
      memo TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      log_id INTEGER REFERENCES logs(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      done INTEGER DEFAULT 0,
      due_date TEXT,
      project TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS presentations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      content TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS learnings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      log_id INTEGER REFERENCES logs(id) ON DELETE SET NULL,
      date TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT DEFAULT '기타',
      importance INTEGER DEFAULT 2,
      apply_when TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  _db = db;
  return db;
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
