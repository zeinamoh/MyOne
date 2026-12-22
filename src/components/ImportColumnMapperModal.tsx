import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type {
  ImportTableKey,
  MyOneDatabase,
  PriorityLevel,
} from '../types/models';
import {
  createId,
  IMPORT_TABLE_FIELDS,
  IMPORT_TABLE_LABELS,
} from '../utils/database';
import type { ParsedSpreadsheet } from '../utils/spreadsheet';
import { Modal } from './Modal';

interface ImportColumnMapperModalProps {
  open: boolean;
  onClose: () => void;
  parsed: ParsedSpreadsheet | null;
  filename: string;
  db: MyOneDatabase;
  onImport: (updater: (prev: MyOneDatabase) => MyOneDatabase, count: number, tableLabel: string) => void;
}

function autoGuessField(header: string, table: ImportTableKey): string {
  const norm = header.toLowerCase().replace(/[^a-z0-9]/g, '');
  const fields = IMPORT_TABLE_FIELDS[table];
  for (const f of fields) {
    const fNorm = f.key.toLowerCase();
    const lNorm = f.label.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (norm === fNorm || norm === lNorm) return f.key;
  }
  if (norm.includes('name') || norm.includes('subject') || norm.includes('task')) {
    if (table === 'contacts') return 'name';
    return 'title';
  }
  if (norm.includes('tel') || norm.includes('mobile') || norm.includes('phone')) return 'phone';
  if (norm.includes('mail')) return 'email';
  if (norm.includes('org') || norm.includes('company')) return 'company';
  if (norm.includes('note') || norm.includes('body') || norm.includes('detail')) {
    return table === 'ideas' ? 'content' : 'notes';
  }
  if (norm.includes('due') || norm.includes('date')) return 'dueDate';
  if (norm.includes('cat') || norm.includes('group')) return 'category';
  if (norm.includes('user') || norm.includes('login')) return 'username';
  if (norm.includes('pass') || norm.includes('secret')) return 'password';
  if (norm.includes('url') || norm.includes('site') || norm.includes('link')) return 'url';
  if (norm.includes('code') || norm.includes('snippet')) return 'code';
  if (norm.includes('lang')) return 'language';
  if (norm.includes('desc')) return 'description';
  return '';
}

export function ImportColumnMapperModal({
  open,
  onClose,
  parsed,
  filename,
  db,
  onImport,
}: ImportColumnMapperModalProps) {
  const [targetTable, setTargetTable] = useState<ImportTableKey>('tasks');
  const [mapping, setMapping] = useState<Record<string, string>>({});

  const effectiveMapping = useMemo(() => {
    if (!parsed) return {};
    const out: Record<string, string> = {};
    for (const h of parsed.headers) {
      out[h] = mapping[h] !== undefined ? mapping[h] : autoGuessField(h, targetTable);
    }
    return out;
  }, [parsed, mapping, targetTable]);

  const fields = IMPORT_TABLE_FIELDS[targetTable];
  const requiredField = fields.find((f) => f.required);
  const hasRequiredMapped = requiredField
    ? Object.values(effectiveMapping).includes(requiredField.key)
    : true;

  const handleConfirm = () => {
    if (!parsed || parsed.rows.length === 0) return;

    const getField = (row: Record<string, string>, fieldKey: string): string => {
      for (const [sourceCol, mappedKey] of Object.entries(effectiveMapping)) {
        if (mappedKey === fieldKey && row[sourceCol] !== undefined) {
          return row[sourceCol].trim();
        }
      }
      return '';
    };

    const resolveCategoryId = (
      prev: MyOneDatabase,
      categoryName: string,
      now: string
    ): { id: string; nextCategories: MyOneDatabase['categories'] } => {
      const trimmed = categoryName.trim();
      if (!trimmed) {
        return {
          id: prev.categories[0]?.id ?? 'cat-personal',
          nextCategories: prev.categories,
        };
      }
      const existing = prev.categories.find(
        (c) => c.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) return { id: existing.id, nextCategories: prev.categories };
      const newCat = {
        id: createId('cat'),
        name: trimmed,
        colorHex: '#2563EB',
        createdAt: now,
        updatedAt: now,
      };
      return { id: newCat.id, nextCategories: [...prev.categories, newCat] };
    };

    const now = new Date().toISOString();
    const requiredKey = requiredField?.key;
    const validRowCount = requiredKey
      ? parsed.rows.filter((row) => getField(row, requiredKey).length > 0).length
      : parsed.rows.length;

    onImport(
      (prev) => {
        let nextCategories = prev.categories;

        if (targetTable === 'tasks') {
          const items = parsed.rows
            .map((row) => {
              const title = getField(row, 'title');
              if (!title) return null;
              const cat = resolveCategoryId({ ...prev, categories: nextCategories }, getField(row, 'category'), now);
              nextCategories = cat.nextCategories;
              const rawPrio = getField(row, 'priority').toLowerCase();
              const priority: PriorityLevel =
                rawPrio === 'high' ? 'High' : rawPrio === 'low' ? 'Low' : 'Medium';
              return {
                id: createId('task'),
                title,
                categoryId: cat.id,
                dueDate: getField(row, 'dueDate'),
                priority,
                isCompleted: false,
                notes: getField(row, 'notes'),
                createdAt: now,
                updatedAt: now,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...prev, categories: nextCategories, tasks: [...items, ...prev.tasks] };
        }

        if (targetTable === 'todos') {
          const items = parsed.rows
            .map((row) => {
              const title = getField(row, 'title');
              if (!title) return null;
              const cat = resolveCategoryId({ ...prev, categories: nextCategories }, getField(row, 'category'), now);
              nextCategories = cat.nextCategories;
              return {
                id: createId('todo'),
                title,
                categoryId: cat.id,
                isDone: false,
                notes: getField(row, 'notes'),
                createdAt: now,
                updatedAt: now,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...prev, categories: nextCategories, todos: [...items, ...prev.todos] };
        }

        if (targetTable === 'passwords') {
          const items = parsed.rows
            .map((row) => {
              const title = getField(row, 'title');
              if (!title) return null;
              const cat = resolveCategoryId({ ...prev, categories: nextCategories }, getField(row, 'category'), now);
              nextCategories = cat.nextCategories;
              return {
                id: createId('pwd'),
                title,
                username: getField(row, 'username'),
                password: getField(row, 'password'),
                url: getField(row, 'url'),
                categoryId: cat.id,
                notes: getField(row, 'notes'),
                createdAt: now,
                updatedAt: now,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...prev, categories: nextCategories, passwords: [...items, ...prev.passwords] };
        }

        if (targetTable === 'contacts') {
          const items = parsed.rows
            .map((row) => {
              const name = getField(row, 'name');
              if (!name) return null;
              return {
                id: createId('ct'),
                name,
                phone: getField(row, 'phone'),
                email: getField(row, 'email'),
                company: getField(row, 'company'),
                notes: getField(row, 'notes'),
                createdAt: now,
                updatedAt: now,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...prev, contacts: [...items, ...prev.contacts] };
        }

        if (targetTable === 'ideas') {
          const items = parsed.rows
            .map((row) => {
              const title = getField(row, 'title');
              if (!title) return null;
              const cat = resolveCategoryId(
                { ...prev, categories: nextCategories },
                getField(row, 'category'),
                now
              );
              nextCategories = cat.nextCategories;
              return {
                id: createId('idea'),
                title,
                categoryId: cat.id,
                content: getField(row, 'content'),
                createdAt: now,
                updatedAt: now,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...prev, categories: nextCategories, ideas: [...items, ...prev.ideas] };
        }

        if (targetTable === 'taskNotes') {
          const items = parsed.rows
            .map((row) => {
              const title = getField(row, 'title');
              if (!title) return null;
              const cat = resolveCategoryId(
                { ...prev, categories: nextCategories },
                getField(row, 'category'),
                now
              );
              nextCategories = cat.nextCategories;
              return {
                id: createId('tnote'),
                title,
                categoryId: cat.id,
                content: getField(row, 'content'),
                createdAt: now,
                updatedAt: now,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...prev, categories: nextCategories, taskNotes: [...items, ...prev.taskNotes] };
        }

        if (targetTable === 'circuits') {
          const items = parsed.rows
            .map((row) => {
              const title = getField(row, 'title');
              if (!title) return null;
              const cat = resolveCategoryId(
                { ...prev, categories: nextCategories },
                getField(row, 'category'),
                now
              );
              nextCategories = cat.nextCategories;
              return {
                id: createId('cir'),
                title,
                categoryId: cat.id,
                description: getField(row, 'description'),
                imageDataUrl: '',
                createdAt: now,
                updatedAt: now,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...prev, categories: nextCategories, circuits: [...items, ...prev.circuits] };
        }

        const items = parsed.rows
          .map((row) => {
            const title = getField(row, 'title');
            if (!title) return null;
            const cat = resolveCategoryId(
              { ...prev, categories: nextCategories },
              getField(row, 'category'),
              now
            );
            nextCategories = cat.nextCategories;
            return {
              id: createId('code'),
              title,
              categoryId: cat.id,
              language: getField(row, 'language') || 'cpp',
              description: getField(row, 'description'),
              code: getField(row, 'code'),
              createdAt: now,
              updatedAt: now,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
        return { ...prev, categories: nextCategories, codes: [...items, ...prev.codes] };
      },
      validRowCount,
      IMPORT_TABLE_LABELS[targetTable]
    );

    setMapping({});
    onClose();
  };

  const sampleRow = parsed?.rows[0] ?? {};

  return (
    <Modal
      open={open && Boolean(parsed)}
      title={`Import with Column Mapping — ${filename}`}
      onClose={() => {
        setMapping({});
        onClose();
      }}
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              setMapping({});
              onClose();
            }}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!hasRequiredMapped || !parsed?.rows.length}
            onClick={handleConfirm}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg cursor-pointer"
          >
            Import {parsed?.rows.length ?? 0} Row(s)
          </button>
        </>
      }
    >
      {parsed && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Destination Table
              </label>
              <select
                value={targetTable}
                onChange={(e) => {
                  setTargetTable(e.target.value as ImportTableKey);
                  setMapping({});
                }}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {(Object.keys(IMPORT_TABLE_LABELS) as ImportTableKey[]).map((key) => (
                  <option key={key} value={key}>
                    {IMPORT_TABLE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {parsed.rows.length} row(s) detected · {parsed.headers.length} column(s)
            </p>
          </div>

          {!hasRequiredMapped && requiredField && (
            <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
              Please map at least one column to the required field: <strong>{requiredField.label}</strong>.
            </p>
          )}

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
            {parsed.headers.map((header) => (
              <div
                key={header}
                className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 px-4 py-3 bg-white dark:bg-[#111827]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{header}</p>
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    Sample: {sampleRow[header] || '(empty)'}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 hidden sm:block" aria-hidden="true" />
                <select
                  value={effectiveMapping[header] ?? ''}
                  onChange={(e) =>
                    setMapping((prev) => ({ ...prev, [header]: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  <option value="">Skip column</option>
                  {fields.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label}
                      {f.required ? ' *' : ''}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Categories referenced by name will be matched automatically or created if missing.
            Currently {db.categories.length} category(s) exist in MyOne.
          </p>
        </div>
      )}
    </Modal>
  );
}
