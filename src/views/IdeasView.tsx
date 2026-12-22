import { useMemo, useState } from 'react';
import { Search, FolderCog } from 'lucide-react';
import type { IdeaItem, MyOneDatabase } from '../types/models';
import { createId, formatShortDate } from '../utils/database';
import { exportSectionPdf } from '../utils/pdfExport';
import {
  AddButton,
  DeleteIconButton,
  EditIconButton,
  PdfPrintActions,
} from '../components/ActionControls';
import { SwipeableRow } from '../components/SwipeableRow';
import { ConfirmDialog, Modal } from '../components/Modal';
import { CategoryManagerModal } from '../components/CategoryManagerModal';

interface IdeasViewProps {
  db: MyOneDatabase;
  onChangeDb: (updater: (prev: MyOneDatabase) => MyOneDatabase) => void;
  onToast: (message: string) => void;
}

export function IdeasView({ db, onChangeDb, onToast }: IdeasViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  const [detail, setDetail] = useState<IdeaItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IdeaItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(db.categories[0]?.id ?? '');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const getCategoryName = (id: string) =>
    db.categories.find((c) => c.id === id)?.name ?? 'Uncategorized';

  const getCategoryColor = (id: string) =>
    db.categories.find((c) => c.id === id)?.colorHex ?? '#64748B';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.ideas.filter((i) => {
      if (categoryFilter !== 'all' && i.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        i.title.toLowerCase().includes(q) ||
        i.content.toLowerCase().includes(q) ||
        getCategoryName(i.categoryId).toLowerCase().includes(q)
      );
    });
  }, [db.ideas, db.categories, categoryFilter, search]);

  const openAdd = () => {
    setEditingId(null);
    setTitle('');
    setCategoryId(
      categoryFilter !== 'all' ? categoryFilter : db.categories[0]?.id ?? ''
    );
    setContent('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (item: IdeaItem) => {
    setDetail(null);
    setEditingId(item.id);
    setTitle(item.title);
    setCategoryId(item.categoryId || db.categories[0]?.id || '');
    setContent(item.content);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Idea title is required.');
      return;
    }
    const targetCategory = categoryId || db.categories[0]?.id || 'cat-personal';
    const now = new Date().toISOString();
    onChangeDb((prev) => ({
      ...prev,
      ideas: editingId
        ? prev.ideas.map((i) =>
            i.id === editingId
              ? { ...i, title: trimmed, categoryId: targetCategory, content, updatedAt: now }
              : i
          )
        : [
            {
              id: createId('idea'),
              title: trimmed,
              categoryId: targetCategory,
              content,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.ideas,
          ],
    }));
    onToast(editingId ? 'Idea updated' : 'Idea saved');
    setEditorOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onChangeDb((prev) => ({
      ...prev,
      ideas: prev.ideas.filter((i) => i.id !== deleteTarget.id),
    }));
    onToast('Idea deleted');
    setDetail(null);
    setDeleteTarget(null);
  };

  const handlePdf = () => {
    exportSectionPdf({
      title: 'Ideas',
      subtitle: `${filtered.length} note(s)`,
      columns: ['Title', 'Category', 'Note', 'Updated'],
      rows: filtered.map((i) => [
        i.title,
        getCategoryName(i.categoryId),
        i.content || '—',
        formatShortDate(i.updatedAt),
      ]),
      filename: 'myone-ideas.pdf',
    });
    onToast('PDF downloaded');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ideas..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setCategoryManagerOpen(true)}
            title="Manage Categories"
            aria-label="Manage Categories"
            className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/70 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <FolderCog className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
          <PdfPrintActions onPdf={handlePdf} onPrint={() => window.print()} />
          <AddButton label="Add Idea" onClick={openAdd} />
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-print">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
          }`}
        >
          All Categories
        </button>
        {db.categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: cat.colorHex }}
              aria-hidden="true"
            />
            {cat.name}
          </button>
        ))}
      </div>

      <div className="print-only mb-4">
        <h1 className="text-xl font-bold">MyOne — Ideas</h1>
        <p className="text-xs text-slate-500">
          Printed {new Date().toLocaleString()} · {filtered.length} note(s)
        </p>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden print-container">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No ideas found.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {search || categoryFilter !== 'all'
                ? 'Try clearing your search or selecting another category.'
                : 'Capture a quick note using the green Add button above.'}
            </p>
          </div>
        ) : (
          filtered.map((idea) => (
            <SwipeableRow
              key={idea.id}
              onClick={() => setDetail(idea)}
              onEdit={() => openEdit(idea)}
              onDelete={() => setDeleteTarget(idea)}
              className="px-4 py-4 flex items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold truncate">{idea.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {idea.content || 'Empty note'}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                  <span style={{ color: getCategoryColor(idea.categoryId) }} className="font-medium">
                    {getCategoryName(idea.categoryId)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Updated {formatShortDate(idea.updatedAt)}</span>
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 no-print">
                <EditIconButton onClick={() => openEdit(idea)} />
                <DeleteIconButton onClick={() => setDeleteTarget(idea)} />
              </div>
            </SwipeableRow>
          ))
        )}
      </div>

      <Modal
        open={editorOpen}
        title={editingId ? 'Edit Idea' : 'New Idea'}
        onClose={() => setEditorOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              Save
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFormError(null);
                }}
                placeholder="Idea headline"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              {formError && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{formError}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Category
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {db.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  title="Manage Categories"
                  aria-label="Manage Categories"
                  onClick={() => setCategoryManagerOpen(true)}
                  className="inline-flex items-center justify-center w-9 h-9 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg shrink-0 cursor-pointer"
                >
                  <FolderCog className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Note
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={7}
              placeholder="Write down the details..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 leading-relaxed resize-y"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(detail)}
        title={detail?.title ?? ''}
        onClose={() => setDetail(null)}
        footer={
          detail && (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1">
                <EditIconButton onClick={() => openEdit(detail)} />
                <DeleteIconButton onClick={() => setDeleteTarget(detail)} />
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span style={{ color: getCategoryColor(detail.categoryId) }} className="font-medium">
                {getCategoryName(detail.categoryId)}
              </span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
              {detail.content || 'No additional text.'}
            </p>
            <p className="text-xs text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800 tabular-nums">
              Created {formatShortDate(detail.createdAt)} · Updated {formatShortDate(detail.updatedAt)}
            </p>
          </div>
        )}
      </Modal>

      <CategoryManagerModal
        open={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        db={db}
        onChangeDb={onChangeDb}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Idea?"
        message={`Delete "${deleteTarget?.title ?? ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
