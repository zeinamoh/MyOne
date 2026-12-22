import { useState } from 'react';
import type { Category, MyOneDatabase } from '../types/models';
import { createId } from '../utils/database';
import { Modal, ConfirmDialog } from './Modal';
import { AddButton, EditIconButton, DeleteIconButton } from './ActionControls';

const COLOR_SWATCHES = [
  '#2563EB',
  '#16A34A',
  '#D97706',
  '#7C3AED',
  '#DC2626',
  '#0891B2',
  '#475569',
];

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
  db: MyOneDatabase;
  onChangeDb: (updater: (prev: MyOneDatabase) => MyOneDatabase) => void;
}

export function CategoryManagerModal({
  open,
  onClose,
  db,
  onChangeDb,
}: CategoryManagerModalProps) {
  const [name, setName] = useState('');
  const [colorHex, setColorHex] = useState(COLOR_SWATCHES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setColorHex(COLOR_SWATCHES[0]);
    setEditingId(null);
    setError(null);
  };

  const countUsage = (categoryId: string) =>
    db.tasks.filter((t) => t.categoryId === categoryId).length +
    db.todos.filter((t) => t.categoryId === categoryId).length +
    db.passwords.filter((p) => p.categoryId === categoryId).length +
    db.taskNotes.filter((n) => n.categoryId === categoryId).length +
    db.ideas.filter((i) => i.categoryId === categoryId).length +
    db.codes.filter((c) => c.categoryId === categoryId).length +
    db.circuits.filter((c) => c.categoryId === categoryId).length;

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Category name is required.');
      return;
    }
    const duplicate = db.categories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase() && c.id !== editingId
    );
    if (duplicate) {
      setError('A category with that name already exists.');
      return;
    }

    const now = new Date().toISOString();
    onChangeDb((prev) => {
      if (editingId) {
        return {
          ...prev,
          categories: prev.categories.map((c) =>
            c.id === editingId ? { ...c, name: trimmed, colorHex, updatedAt: now } : c
          ),
        };
      }
      return {
        ...prev,
        categories: [
          ...prev.categories,
          { id: createId('cat'), name: trimmed, colorHex, createdAt: now, updatedAt: now },
        ],
      };
    });
    resetForm();
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setColorHex(cat.colorHex);
    setError(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (db.categories.length <= 1) {
      setError('At least one category must remain.');
      setDeleteTarget(null);
      return;
    }
    const fallback = db.categories.find((c) => c.id !== deleteTarget.id)!;
    const now = new Date().toISOString();

    onChangeDb((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== deleteTarget.id),
      tasks: prev.tasks.map((t) =>
        t.categoryId === deleteTarget.id ? { ...t, categoryId: fallback.id, updatedAt: now } : t
      ),
      todos: prev.todos.map((t) =>
        t.categoryId === deleteTarget.id ? { ...t, categoryId: fallback.id, updatedAt: now } : t
      ),
      passwords: prev.passwords.map((p) =>
        p.categoryId === deleteTarget.id ? { ...p, categoryId: fallback.id, updatedAt: now } : p
      ),
      taskNotes: prev.taskNotes.map((n) =>
        n.categoryId === deleteTarget.id ? { ...n, categoryId: fallback.id, updatedAt: now } : n
      ),
      ideas: prev.ideas.map((i) =>
        i.categoryId === deleteTarget.id ? { ...i, categoryId: fallback.id, updatedAt: now } : i
      ),
      codes: prev.codes.map((c) =>
        c.categoryId === deleteTarget.id ? { ...c, categoryId: fallback.id, updatedAt: now } : c
      ),
      circuits: prev.circuits.map((c) =>
        c.categoryId === deleteTarget.id ? { ...c, categoryId: fallback.id, updatedAt: now } : c
      ),
    }));

    if (editingId === deleteTarget.id) resetForm();
    setDeleteTarget(null);
  };

  return (
    <>
      <Modal
        open={open}
        title="Category Manager"
        onClose={() => {
          resetForm();
          onClose();
        }}
        maxWidthClass="max-w-md"
        zIndexClass="z-[60]"
      >
        <div className="space-y-5">
          <div className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {editingId ? 'Edit Category' : 'New Category'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                }}
                placeholder="Category name"
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              {editingId ? (
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-3.5 py-2 text-sm font-semibold text-blue-600 dark:text-blue-400 bg-transparent hover:underline cursor-pointer whitespace-nowrap"
                >
                  Save
                </button>
              ) : (
                <AddButton label="Add" onClick={handleSave} />
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => setColorHex(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                      colorHex === hex
                        ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#111827] scale-110'
                        : 'hover:scale-105'
                    }`}
                  />
                ))}
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {db.categories.map((cat) => {
              const used = countUsage(cat.id);
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.colorHex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{cat.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {used} {used === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <EditIconButton
                      title={`Edit ${cat.name}`}
                      ariaLabel={`Edit ${cat.name}`}
                      onClick={() => startEdit(cat)}
                    />
                    <DeleteIconButton
                      title={`Delete ${cat.name}`}
                      ariaLabel={`Delete ${cat.name}`}
                      onClick={() => setDeleteTarget(cat)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? Any items assigned to it will be reassigned to another category.`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
