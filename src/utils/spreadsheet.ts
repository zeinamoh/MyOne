import * as XLSX from 'xlsx';
import type { ImportTableKey, MyOneDatabase } from '../types/models';

export interface ParsedSpreadsheet {
  headers: string[];
  rows: Record<string, string>[];
  sheetNames: string[];
}

function getCategoryName(db: MyOneDatabase, categoryId: string): string {
  return db.categories.find((c) => c.id === categoryId)?.name ?? 'General';
}

function buildRowsForTable(db: MyOneDatabase, table: ImportTableKey): Record<string, string | boolean>[] {
  switch (table) {
    case 'tasks':
      return db.tasks.map((t) => ({
        Title: t.title,
        Category: getCategoryName(db, t.categoryId),
        'Due Date': t.dueDate,
        Priority: t.priority,
        Completed: t.isCompleted ? 'Yes' : 'No',
        Notes: t.notes,
      }));
    case 'todos':
      return db.todos.map((t) => ({
        Title: t.title,
        Category: getCategoryName(db, t.categoryId),
        Done: t.isDone ? 'Yes' : 'No',
        Notes: t.notes,
      }));
    case 'passwords':
      return db.passwords.map((p) => ({
        Title: p.title,
        Username: p.username,
        Password: p.password,
        URL: p.url,
        Category: getCategoryName(db, p.categoryId),
        Notes: p.notes,
      }));
    case 'taskNotes':
      return db.taskNotes.map((n) => ({
        Title: n.title,
        Category: getCategoryName(db, n.categoryId),
        Content: n.content,
        Updated: n.updatedAt.slice(0, 10),
      }));
    case 'contacts':
      return db.contacts.map((c) => ({
        Name: c.name,
        Phone: c.phone,
        Email: c.email,
        Company: c.company,
        Notes: c.notes,
      }));
    case 'ideas':
      return db.ideas.map((i) => ({
        Title: i.title,
        Category: getCategoryName(db, i.categoryId),
        Content: i.content,
        Updated: i.updatedAt.slice(0, 10),
      }));
    case 'codes':
      return db.codes.map((c) => ({
        Title: c.title,
        Category: getCategoryName(db, c.categoryId),
        Language: c.language,
        Description: c.description,
        Code: c.code,
      }));
    case 'circuits':
      return db.circuits.map((c) => ({
        Title: c.title,
        Category: getCategoryName(db, c.categoryId),
        Description: c.description,
        Updated: c.updatedAt.slice(0, 10),
      }));
  }
}

export function exportFullWorkbookXlsx(db: MyOneDatabase): void {
  const wb = XLSX.utils.book_new();
  const tables: { key: ImportTableKey; name: string }[] = [
    { key: 'tasks', name: 'Tasks' },
    { key: 'todos', name: 'ToDo List' },
    { key: 'passwords', name: 'Passwords' },
    { key: 'taskNotes', name: 'Notes' },
    { key: 'contacts', name: 'Contacts' },
    { key: 'ideas', name: 'Ideas' },
    { key: 'codes', name: 'Codes' },
    { key: 'circuits', name: 'Circuits' },
  ];

  for (const t of tables) {
    const data = buildRowsForTable(db, t.key);
    const ws = XLSX.utils.json_to_sheet(data.length > 0 ? data : [{ Empty: '' }]);
    XLSX.utils.book_append_sheet(wb, ws, t.name);
  }

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `myone-export-${stamp}.xlsx`);
}

export function exportTableXlsx(db: MyOneDatabase, table: ImportTableKey): void {
  const wb = XLSX.utils.book_new();
  const data = buildRowsForTable(db, table);
  const ws = XLSX.utils.json_to_sheet(data.length > 0 ? data : [{ Empty: '' }]);
  XLSX.utils.book_append_sheet(wb, ws, table);
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `myone-${table}-${stamp}.xlsx`);
}

export function exportTableCsv(db: MyOneDatabase, table: ImportTableKey): void {
  const data = buildRowsForTable(db, table);
  const ws = XLSX.utils.json_to_sheet(data.length > 0 ? data : [{ Empty: '' }]);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `myone-${table}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSpreadsheet> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const headersSet = new Set<string>();
  const rows: Record<string, string>[] = rawRows.map((row) => {
    const clean: Record<string, string> = {};
    for (const [key, val] of Object.entries(row)) {
      const k = key.trim();
      if (!k) continue;
      headersSet.add(k);
      clean[k] = String(val ?? '').trim();
    }
    return clean;
  });

  return {
    headers: Array.from(headersSet),
    rows,
    sheetNames: workbook.SheetNames,
  };
}
