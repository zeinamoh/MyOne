import type { ImportTableKey, MyOneDatabase, TableFieldDef } from '../types/models';
import { SEED_DATABASE } from '../data/seedData';

const STORAGE_KEY = 'myone_local_db_v1';
const THEME_KEY = 'myone_theme_mode_v1';

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function loadDatabase(): MyOneDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATABASE));
      return structuredClone(SEED_DATABASE);
    }
    const parsed = JSON.parse(raw) as Partial<MyOneDatabase>;
    const categories =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : structuredClone(SEED_DATABASE.categories);
    const defaultCategoryId = categories[0]?.id ?? 'cat-personal';

    return {
      schemaVersion: 1,
      categories,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      todos: Array.isArray(parsed.todos) ? parsed.todos : [],
      passwords: Array.isArray(parsed.passwords) ? parsed.passwords : [],
      taskNotes: Array.isArray(parsed.taskNotes)
        ? parsed.taskNotes.map((n) => ({ ...n, categoryId: n.categoryId || defaultCategoryId }))
        : structuredClone(SEED_DATABASE.taskNotes),
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      ideas: Array.isArray(parsed.ideas)
        ? parsed.ideas.map((i) => ({ ...i, categoryId: i.categoryId || defaultCategoryId }))
        : [],
      codes: Array.isArray(parsed.codes)
        ? parsed.codes.map((c) => ({ ...c, categoryId: c.categoryId || defaultCategoryId }))
        : [],
      circuits: Array.isArray(parsed.circuits)
        ? parsed.circuits.map((c) => ({ ...c, categoryId: c.categoryId || defaultCategoryId }))
        : structuredClone(SEED_DATABASE.circuits),
      syncPreferences: parsed.syncPreferences ?? structuredClone(SEED_DATABASE.syncPreferences),
    };
  } catch {
    return structuredClone(SEED_DATABASE);
  }
}

export function saveDatabase(db: MyOneDatabase): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function loadThemeMode(): 'light' | 'dark' | 'system' {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  return 'system';
}

export function saveThemeMode(mode: 'light' | 'dark' | 'system'): void {
  localStorage.setItem(THEME_KEY, mode);
}

export function generateBackupFilename(ext: string): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `myone-backup-${stamp}.${ext}`;
}

export function downloadBlob(content: Blob | string, filename: string, mime = 'application/octet-stream'): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function sqlEscape(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

export function generateSqliteDump(db: MyOneDatabase): string {
  const lines: string[] = [
    '-- MyOne SQLite3 Backup Dump',
    `-- Exported: ${new Date().toISOString()}`,
    'PRAGMA foreign_keys = ON;',
    'BEGIN TRANSACTION;',
    '',
    'CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, name TEXT NOT NULL, color_hex TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, title TEXT NOT NULL, category_id TEXT, due_date TEXT, priority TEXT, is_completed INTEGER, notes TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS todo_items (id TEXT PRIMARY KEY, title TEXT NOT NULL, category_id TEXT, is_done INTEGER, notes TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS password_entries (id TEXT PRIMARY KEY, title TEXT NOT NULL, username TEXT, password TEXT, url TEXT, category_id TEXT, notes TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS task_notes (id TEXT PRIMARY KEY, title TEXT NOT NULL, category_id TEXT, content TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS contacts (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, email TEXT, company TEXT, notes TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS ideas (id TEXT PRIMARY KEY, title TEXT NOT NULL, category_id TEXT, content TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS code_snippets (id TEXT PRIMARY KEY, title TEXT NOT NULL, category_id TEXT, language TEXT, description TEXT, code TEXT, created_at TEXT, updated_at TEXT);',
    'CREATE TABLE IF NOT EXISTS circuits (id TEXT PRIMARY KEY, title TEXT NOT NULL, category_id TEXT, description TEXT, image_data TEXT, created_at TEXT, updated_at TEXT);',
    '',
  ];

  for (const c of db.categories) {
    lines.push(`INSERT OR REPLACE INTO categories VALUES (${sqlEscape(c.id)}, ${sqlEscape(c.name)}, ${sqlEscape(c.colorHex)}, ${sqlEscape(c.createdAt)}, ${sqlEscape(c.updatedAt)});`);
  }
  for (const t of db.tasks) {
    lines.push(`INSERT OR REPLACE INTO tasks VALUES (${sqlEscape(t.id)}, ${sqlEscape(t.title)}, ${sqlEscape(t.categoryId)}, ${sqlEscape(t.dueDate)}, ${sqlEscape(t.priority)}, ${sqlEscape(t.isCompleted)}, ${sqlEscape(t.notes)}, ${sqlEscape(t.createdAt)}, ${sqlEscape(t.updatedAt)});`);
  }
  for (const td of db.todos) {
    lines.push(`INSERT OR REPLACE INTO todo_items VALUES (${sqlEscape(td.id)}, ${sqlEscape(td.title)}, ${sqlEscape(td.categoryId)}, ${sqlEscape(td.isDone)}, ${sqlEscape(td.notes)}, ${sqlEscape(td.createdAt)}, ${sqlEscape(td.updatedAt)});`);
  }
  for (const p of db.passwords) {
    lines.push(`INSERT OR REPLACE INTO password_entries VALUES (${sqlEscape(p.id)}, ${sqlEscape(p.title)}, ${sqlEscape(p.username)}, ${sqlEscape(p.password)}, ${sqlEscape(p.url)}, ${sqlEscape(p.categoryId)}, ${sqlEscape(p.notes)}, ${sqlEscape(p.createdAt)}, ${sqlEscape(p.updatedAt)});`);
  }
  for (const n of db.taskNotes) {
    lines.push(`INSERT OR REPLACE INTO task_notes VALUES (${sqlEscape(n.id)}, ${sqlEscape(n.title)}, ${sqlEscape(n.categoryId)}, ${sqlEscape(n.content)}, ${sqlEscape(n.createdAt)}, ${sqlEscape(n.updatedAt)});`);
  }
  for (const ct of db.contacts) {
    lines.push(`INSERT OR REPLACE INTO contacts VALUES (${sqlEscape(ct.id)}, ${sqlEscape(ct.name)}, ${sqlEscape(ct.phone)}, ${sqlEscape(ct.email)}, ${sqlEscape(ct.company)}, ${sqlEscape(ct.notes)}, ${sqlEscape(ct.createdAt)}, ${sqlEscape(ct.updatedAt)});`);
  }
  for (const i of db.ideas) {
    lines.push(`INSERT OR REPLACE INTO ideas VALUES (${sqlEscape(i.id)}, ${sqlEscape(i.title)}, ${sqlEscape(i.categoryId)}, ${sqlEscape(i.content)}, ${sqlEscape(i.createdAt)}, ${sqlEscape(i.updatedAt)});`);
  }
  for (const cd of db.codes) {
    lines.push(`INSERT OR REPLACE INTO code_snippets VALUES (${sqlEscape(cd.id)}, ${sqlEscape(cd.title)}, ${sqlEscape(cd.categoryId)}, ${sqlEscape(cd.language)}, ${sqlEscape(cd.description)}, ${sqlEscape(cd.code)}, ${sqlEscape(cd.createdAt)}, ${sqlEscape(cd.updatedAt)});`);
  }
  for (const cir of db.circuits) {
    lines.push(`INSERT OR REPLACE INTO circuits VALUES (${sqlEscape(cir.id)}, ${sqlEscape(cir.title)}, ${sqlEscape(cir.categoryId)}, ${sqlEscape(cir.description)}, ${sqlEscape(cir.imageDataUrl.slice(0, 120))}, ${sqlEscape(cir.createdAt)}, ${sqlEscape(cir.updatedAt)});`);
  }

  lines.push('', 'COMMIT;', '');
  return lines.join('\n');
}

export const IMPORT_TABLE_FIELDS: Record<ImportTableKey, TableFieldDef[]> = {
  tasks: [
    { key: 'title', label: 'Title', required: true },
    { key: 'category', label: 'Category Name' },
    { key: 'dueDate', label: 'Due Date (YYYY-MM-DD)' },
    { key: 'priority', label: 'Priority (Low/Medium/High)' },
    { key: 'notes', label: 'Notes' },
  ],
  todos: [
    { key: 'title', label: 'Title', required: true },
    { key: 'category', label: 'Category Name' },
    { key: 'notes', label: 'Notes' },
  ],
  passwords: [
    { key: 'title', label: 'Service / Title', required: true },
    { key: 'username', label: 'Username / Email' },
    { key: 'password', label: 'Password' },
    { key: 'url', label: 'URL' },
    { key: 'category', label: 'Category Name' },
    { key: 'notes', label: 'Notes' },
  ],
  taskNotes: [
    { key: 'title', label: 'Title', required: true },
    { key: 'category', label: 'Category Name' },
    { key: 'content', label: 'Note Content' },
  ],
  contacts: [
    { key: 'name', label: 'Full Name', required: true },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'company', label: 'Company' },
    { key: 'notes', label: 'Notes' },
  ],
  ideas: [
    { key: 'title', label: 'Title', required: true },
    { key: 'category', label: 'Category Name' },
    { key: 'content', label: 'Idea Note' },
  ],
  codes: [
    { key: 'title', label: 'Snippet Title', required: true },
    { key: 'category', label: 'Category Name' },
    { key: 'language', label: 'Language (default: cpp)' },
    { key: 'description', label: 'Description' },
    { key: 'code', label: 'Code Body' },
  ],
  circuits: [
    { key: 'title', label: 'Circuit Title', required: true },
    { key: 'category', label: 'Category Name' },
    { key: 'description', label: 'Description' },
  ],
};

export const IMPORT_TABLE_LABELS: Record<ImportTableKey, string> = {
  tasks: 'Tasks',
  todos: 'ToDo List',
  passwords: 'Passwords',
  taskNotes: 'Notes',
  contacts: 'Contacts',
  ideas: 'Ideas',
  codes: 'Code Snippets',
  circuits: 'Circuits',
};

export function generateStrongPassword(length = 18): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-+=';
  const arr = new Uint32Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * alphabet.length);
  }
  return Array.from(arr, (n) => alphabet[n % alphabet.length]).join('');
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
