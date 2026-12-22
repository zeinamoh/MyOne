import { useMemo, useState } from 'react';
import { Search, Copy, Check, FolderCog } from 'lucide-react';
import type { CodeSnippet, MyOneDatabase } from '../types/models';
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
import { CppCodeEditor, CppCodeView } from '../components/CppHighlighter';
import { CategoryManagerModal } from '../components/CategoryManagerModal';

interface CodesViewProps {
  db: MyOneDatabase;
  onChangeDb: (updater: (prev: MyOneDatabase) => MyOneDatabase) => void;
  onToast: (message: string) => void;
}

export function CodesView({ db, onChangeDb, onToast }: CodesViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  const [detail, setDetail] = useState<CodeSnippet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CodeSnippet | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(db.categories[0]?.id ?? '');
  const [language, setLanguage] = useState('cpp');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const getCategoryName = (id: string) =>
    db.categories.find((c) => c.id === id)?.name ?? 'Uncategorized';

  const getCategoryColor = (id: string) =>
    db.categories.find((c) => c.id === id)?.colorHex ?? '#64748B';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.codes.filter((c) => {
      if (categoryFilter !== 'all' && c.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.language.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        getCategoryName(c.categoryId).toLowerCase().includes(q)
      );
    });
  }, [db.codes, db.categories, categoryFilter, search]);

  const openAdd = () => {
    setEditingId(null);
    setTitle('');
    setCategoryId(
      categoryFilter !== 'all' ? categoryFilter : db.categories[0]?.id ?? ''
    );
    setLanguage('cpp');
    setDescription('');
    setCode('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (snippet: CodeSnippet) => {
    setDetail(null);
    setEditingId(snippet.id);
    setTitle(snippet.title);
    setCategoryId(snippet.categoryId || db.categories[0]?.id || '');
    setLanguage(snippet.language || 'cpp');
    setDescription(snippet.description);
    setCode(snippet.code);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Snippet title is required.');
      return;
    }
    const targetCategory = categoryId || db.categories[0]?.id || 'cat-dev';
    const now = new Date().toISOString();
    onChangeDb((prev) => ({
      ...prev,
      codes: editingId
        ? prev.codes.map((c) =>
            c.id === editingId
              ? {
                  ...c,
                  title: trimmed,
                  categoryId: targetCategory,
                  language,
                  description: description.trim(),
                  code,
                  updatedAt: now,
                }
              : c
          )
        : [
            {
              id: createId('code'),
              title: trimmed,
              categoryId: targetCategory,
              language,
              description: description.trim(),
              code,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.codes,
          ],
    }));
    onToast(editingId ? 'Snippet updated' : 'Snippet saved');
    setEditorOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onChangeDb((prev) => ({
      ...prev,
      codes: prev.codes.filter((c) => c.id !== deleteTarget.id),
    }));
    onToast('Snippet deleted');
    setDetail(null);
    setDeleteTarget(null);
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      onToast('Code copied');
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      onToast('Copy unavailable in this browser');
    }
  };

  const handlePdf = () => {
    exportSectionPdf({
      title: 'Code Snippets',
      subtitle: `${filtered.length} snippet(s)`,
      columns: ['Title', 'Category', 'Language', 'Description', 'Code'],
      rows: filtered.map((c) => [
        c.title,
        getCategoryName(c.categoryId),
        c.language.toUpperCase(),
        c.description || '—',
        c.code,
      ]),
      filename: 'myone-codes.pdf',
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
            placeholder="Search C++ snippets, descriptions, or code..."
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
          <AddButton label="Add Snippet" onClick={openAdd} />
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
        <h1 className="text-xl font-bold">MyOne — Code Snippets</h1>
        <p className="text-xs text-slate-500">
          Printed {new Date().toLocaleString()} · {filtered.length} snippet(s)
        </p>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden print-container">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No code snippets found.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {search || categoryFilter !== 'all'
                ? 'Try clearing your search or selecting another category.'
                : 'Save reusable C++ snippets with live syntax highlighting using the green Add button.'}
            </p>
          </div>
        ) : (
          filtered.map((snippet) => (
            <SwipeableRow
              key={snippet.id}
              onClick={() => setDetail(snippet)}
              onEdit={() => openEdit(snippet)}
              onDelete={() => setDeleteTarget(snippet)}
              className="p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{snippet.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span style={{ color: getCategoryColor(snippet.categoryId) }} className="font-medium">
                      {getCategoryName(snippet.categoryId)}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{snippet.language === 'cpp' ? 'C++' : snippet.language.toUpperCase()}</span>
                    {snippet.description && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{snippet.description}</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0 no-print">
                  <button
                    type="button"
                    title="Copy Code"
                    aria-label="Copy code"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopy(snippet.id, snippet.code);
                    }}
                    className="inline-flex items-center justify-center w-9 h-9 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    {copiedId === snippet.id ? (
                      <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  <EditIconButton onClick={() => openEdit(snippet)} />
                  <DeleteIconButton onClick={() => setDeleteTarget(snippet)} />
                </div>
              </div>

              <CppCodeView code={snippet.code} language={snippet.language} maxLines={8} />
            </SwipeableRow>
          ))
        )}
      </div>

      {/* Add / Edit Snippet Modal with live C++ syntax highlighting */}
      <Modal
        open={editorOpen}
        title={editingId ? 'Edit Code Snippet' : 'Add Code Snippet'}
        onClose={() => setEditorOpen(false)}
        maxWidthClass="max-w-2xl"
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
              placeholder="e.g. Fast Ring Buffer"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            {formError && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{formError}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="cpp">C++</option>
                <option value="c">C</option>
                <option value="dart">Dart</option>
                <option value="python">Python</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of what this snippet does"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Code (live C++ syntax highlighting)
            </label>
            <CppCodeEditor
              value={code}
              language={language}
              onChange={setCode}
              minHeightClass="min-h-[260px]"
            />
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detail)}
        title={detail?.title ?? ''}
        onClose={() => setDetail(null)}
        maxWidthClass="max-w-2xl"
        footer={
          detail && (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1">
                <EditIconButton onClick={() => openEdit(detail)} />
                <DeleteIconButton onClick={() => setDeleteTarget(detail)} />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Copy Code"
                  aria-label="Copy Code"
                  onClick={() => handleCopy(detail.id, detail.code)}
                  className="inline-flex items-center justify-center w-9 h-9 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  {copiedId === detail.id ? (
                    <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span style={{ color: getCategoryColor(detail.categoryId) }} className="font-medium">
                {getCategoryName(detail.categoryId)}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{detail.language === 'cpp' ? 'C++' : detail.language.toUpperCase()}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">Updated {formatShortDate(detail.updatedAt)}</span>
            </p>
            {detail.description && (
              <p className="text-sm text-slate-700 dark:text-slate-300">{detail.description}</p>
            )}
            <CppCodeView code={detail.code} language={detail.language} />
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
        title="Delete Snippet?"
        message={`Delete "${deleteTarget?.title ?? ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
