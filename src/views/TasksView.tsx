import { useMemo, useState } from 'react';
import {
  CheckSquare,
  ListTodo,
  Square,
  StickyNote,
  Eye,
  EyeOff,
  Copy,
  Check,
  Search,
  FolderCog,
  KeyRound,
} from 'lucide-react';
import type {
  MyOneDatabase,
  PasswordEntry,
  PriorityLevel,
  TaskItem,
  TaskNote,
  TasksSubTab,
  TodoItem,
} from '../types/models';
import {
  createId,
  formatShortDate,
  generateStrongPassword,
} from '../utils/database';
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

interface TasksViewProps {
  db: MyOneDatabase;
  onChangeDb: (updater: (prev: MyOneDatabase) => MyOneDatabase) => void;
  onToast: (message: string) => void;
}

type DetailRecord =
  | { kind: 'task'; item: TaskItem }
  | { kind: 'todo'; item: TodoItem }
  | { kind: 'password'; item: PasswordEntry }
  | { kind: 'note'; item: TaskNote };

export function TasksView({ db, onChangeDb, onToast }: TasksViewProps) {
  const [subTab, setSubTab] = useState<TasksSubTab>('task');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  const [detail, setDetail] = useState<DetailRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DetailRecord | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Shared form fields
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(db.categories[0]?.id ?? '');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [notes, setNotes] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [url, setUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const getCategoryName = (id: string) =>
    db.categories.find((c) => c.id === id)?.name ?? 'Uncategorized';

  const getCategoryColor = (id: string) =>
    db.categories.find((c) => c.id === id)?.colorHex ?? '#64748B';

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setCategoryId(
      categoryFilter !== 'all' ? categoryFilter : db.categories[0]?.id ?? ''
    );
    setDueDate(new Date().toISOString().slice(0, 10));
    setPriority('Medium');
    setNotes('');
    setUsername('');
    setPassword('');
    setUrl('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (record: DetailRecord) => {
    setDetail(null);
    setEditingId(record.item.id);
    setFormError(null);
    setSubTab(
      record.kind === 'password' ? 'passwords' : record.kind
    );
    setTitle(record.item.title);
    setCategoryId(record.item.categoryId);
    if (record.kind === 'note') {
      setNotes(record.item.content);
    } else {
      setNotes(record.item.notes);
    }
    if (record.kind === 'task') {
      setDueDate(record.item.dueDate);
      setPriority(record.item.priority);
    }
    if (record.kind === 'password') {
      setUsername(record.item.username);
      setPassword(record.item.password);
      setUrl(record.item.url);
    }
    setEditorOpen(true);
  };

  const handleSave = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Title is required.');
      return;
    }
    const targetCategory = categoryId || db.categories[0]?.id || 'cat-personal';
    const now = new Date().toISOString();

    if (subTab === 'task') {
      onChangeDb((prev) => ({
        ...prev,
        tasks: editingId
          ? prev.tasks.map((t) =>
              t.id === editingId
                ? { ...t, title: trimmedTitle, categoryId: targetCategory, dueDate, priority, notes, updatedAt: now }
                : t
            )
          : [
              {
                id: createId('task'),
                title: trimmedTitle,
                categoryId: targetCategory,
                dueDate,
                priority,
                isCompleted: false,
                notes,
                createdAt: now,
                updatedAt: now,
              },
              ...prev.tasks,
            ],
      }));
      onToast(editingId ? 'Task updated' : 'Task added');
    } else if (subTab === 'todo') {
      onChangeDb((prev) => ({
        ...prev,
        todos: editingId
          ? prev.todos.map((t) =>
              t.id === editingId
                ? { ...t, title: trimmedTitle, categoryId: targetCategory, notes, updatedAt: now }
                : t
            )
          : [
              {
                id: createId('todo'),
                title: trimmedTitle,
                categoryId: targetCategory,
                isDone: false,
                notes,
                createdAt: now,
                updatedAt: now,
              },
              ...prev.todos,
            ],
      }));
      onToast(editingId ? 'ToDo item updated' : 'ToDo item added');
    } else if (subTab === 'passwords') {
      onChangeDb((prev) => ({
        ...prev,
        passwords: editingId
          ? prev.passwords.map((p) =>
              p.id === editingId
                ? {
                    ...p,
                    title: trimmedTitle,
                    username: username.trim(),
                    password,
                    url: url.trim(),
                    categoryId: targetCategory,
                    notes,
                    updatedAt: now,
                  }
                : p
            )
          : [
              {
                id: createId('pwd'),
                title: trimmedTitle,
                username: username.trim(),
                password,
                url: url.trim(),
                categoryId: targetCategory,
                notes,
                createdAt: now,
                updatedAt: now,
              },
              ...prev.passwords,
            ],
      }));
      onToast(editingId ? 'Password entry updated' : 'Password entry added');
    } else {
      onChangeDb((prev) => ({
        ...prev,
        taskNotes: editingId
          ? prev.taskNotes.map((n) =>
              n.id === editingId
                ? { ...n, title: trimmedTitle, categoryId: targetCategory, content: notes, updatedAt: now }
                : n
            )
          : [
              {
                id: createId('tnote'),
                title: trimmedTitle,
                categoryId: targetCategory,
                content: notes,
                createdAt: now,
                updatedAt: now,
              },
              ...prev.taskNotes,
            ],
      }));
      onToast(editingId ? 'Note updated' : 'Note added');
    }

    setEditorOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'task') {
      onChangeDb((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== deleteTarget.item.id),
      }));
      onToast('Task deleted');
    } else if (deleteTarget.kind === 'todo') {
      onChangeDb((prev) => ({
        ...prev,
        todos: prev.todos.filter((t) => t.id !== deleteTarget.item.id),
      }));
      onToast('ToDo item deleted');
    } else if (deleteTarget.kind === 'password') {
      onChangeDb((prev) => ({
        ...prev,
        passwords: prev.passwords.filter((p) => p.id !== deleteTarget.item.id),
      }));
      onToast('Password entry deleted');
    } else {
      onChangeDb((prev) => ({
        ...prev,
        taskNotes: prev.taskNotes.filter((n) => n.id !== deleteTarget.item.id),
      }));
      onToast('Note deleted');
    }
    setDetail(null);
    setDeleteTarget(null);
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyText = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onToast(`${label} copied`);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      onToast('Copy unavailable in this browser');
    }
  };

  const q = search.trim().toLowerCase();

  const filteredTasks = useMemo(
    () =>
      db.tasks.filter((t) => {
        if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q) ||
          getCategoryName(t.categoryId).toLowerCase().includes(q)
        );
      }),
    [db.tasks, db.categories, categoryFilter, q]
  );

  const filteredTodos = useMemo(
    () =>
      db.todos.filter((t) => {
        if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q) ||
          getCategoryName(t.categoryId).toLowerCase().includes(q)
        );
      }),
    [db.todos, db.categories, categoryFilter, q]
  );

  const filteredPasswords = useMemo(
    () =>
      db.passwords.filter((p) => {
        if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.username.toLowerCase().includes(q) ||
          p.url.toLowerCase().includes(q) ||
          getCategoryName(p.categoryId).toLowerCase().includes(q)
        );
      }),
    [db.passwords, db.categories, categoryFilter, q]
  );

  const filteredNotes = useMemo(
    () =>
      db.taskNotes.filter((n) => {
        if (categoryFilter !== 'all' && n.categoryId !== categoryFilter) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          getCategoryName(n.categoryId).toLowerCase().includes(q)
        );
      }),
    [db.taskNotes, db.categories, categoryFilter, q]
  );

  const handleExportPdf = () => {
    if (subTab === 'task') {
      exportSectionPdf({
        title: 'Tasks',
        subtitle: `${filteredTasks.length} item(s)`,
        columns: ['Status', 'Title', 'Category', 'Priority', 'Due Date', 'Notes'],
        rows: filteredTasks.map((t) => [
          t.isCompleted ? 'Done' : 'Open',
          t.title,
          getCategoryName(t.categoryId),
          t.priority,
          formatShortDate(t.dueDate),
          t.notes || '—',
        ]),
        filename: 'myone-tasks.pdf',
      });
    } else if (subTab === 'todo') {
      exportSectionPdf({
        title: 'ToDo List',
        subtitle: `${filteredTodos.length} item(s)`,
        columns: ['Status', 'Item', 'Category', 'Notes'],
        rows: filteredTodos.map((t) => [
          t.isDone ? 'Done' : 'Open',
          t.title,
          getCategoryName(t.categoryId),
          t.notes || '—',
        ]),
        filename: 'myone-todos.pdf',
      });
    } else if (subTab === 'passwords') {
      exportSectionPdf({
        title: 'Passwords Directory',
        subtitle: `${filteredPasswords.length} entry(s) — passwords masked for printing`,
        columns: ['Service', 'Username', 'Password', 'Category', 'URL'],
        rows: filteredPasswords.map((p) => [
          p.title,
          p.username || '—',
          p.password ? '••••••••' : '—',
          getCategoryName(p.categoryId),
          p.url || '—',
        ]),
        filename: 'myone-passwords.pdf',
      });
    } else {
      exportSectionPdf({
        title: 'Notes',
        subtitle: `${filteredNotes.length} note(s)`,
        columns: ['Title', 'Category', 'Content', 'Updated'],
        rows: filteredNotes.map((n) => [
          n.title,
          getCategoryName(n.categoryId),
          n.content || '—',
          formatShortDate(n.updatedAt),
        ]),
        filename: 'myone-notes.pdf',
      });
    }
    onToast('PDF downloaded');
  };

  const activeCount =
    subTab === 'task'
      ? filteredTasks.length
      : subTab === 'todo'
      ? filteredTodos.length
      : subTab === 'passwords'
      ? filteredPasswords.length
      : filteredNotes.length;

  const sectionLabel =
    subTab === 'task'
      ? 'Tasks'
      : subTab === 'todo'
      ? 'ToDo List'
      : subTab === 'passwords'
      ? 'Passwords'
      : 'Note';

  return (
    <div className="space-y-4">
      {/* Segmented Sub-Menu: Task / ToDo List / Passwords / Note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div
          role="tablist"
          aria-label="Tasks sections"
          className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl w-full sm:w-auto"
        >
          {([
            { id: 'task', label: 'Task', count: db.tasks.length, icon: CheckSquare },
            { id: 'todo', label: 'ToDo List', count: db.todos.length, icon: ListTodo },
            { id: 'passwords', label: 'Passwords', count: db.passwords.length, icon: KeyRound },
            { id: 'note', label: 'Note', count: db.taskNotes.length, icon: StickyNote },
          ] as const).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-selected={active}
                onClick={() => setSubTab(item.id)}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 sm:px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-[18px] h-[18px] sm:hidden shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="hidden sm:inline text-xs opacity-65 tabular-nums ml-0.5">
                  {item.count}
                </span>
              </button>
            );
          })}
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
          <PdfPrintActions onPdf={handleExportPdf} onPrint={() => window.print()} />
          <AddButton
            label={`Add ${sectionLabel}`}
            onClick={openAddModal}
          />
        </div>
      </div>

      {/* Search + Category Filter Row */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 no-print">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${sectionLabel.toLowerCase()}...`}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
      </div>

      {/* Print Heading */}
      <div className="print-only mb-4">
        <h1 className="text-xl font-bold">MyOne — {sectionLabel}</h1>
        <p className="text-xs text-slate-500">
          Printed {new Date().toLocaleString()} · {activeCount} record(s)
        </p>
      </div>

      {/* List Container */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden print-container">
        {activeCount === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No {sectionLabel.toLowerCase()} entries found.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {search || categoryFilter !== 'all'
                ? 'Try clearing your search or selecting another category.'
                : 'Use the green + button above to create your first entry.'}
            </p>
          </div>
        ) : subTab === 'task' ? (
          filteredTasks.map((task) => (
            <SwipeableRow
              key={task.id}
              onClick={() => setDetail({ kind: 'task', item: task })}
              onEdit={() => openEditModal({ kind: 'task', item: task })}
              onDelete={() => setDeleteTarget({ kind: 'task', item: task })}
              className="px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={task.isCompleted ? 'Mark incomplete' : 'Mark complete'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeDb((prev) => ({
                      ...prev,
                      tasks: prev.tasks.map((t) =>
                        t.id === task.id
                          ? { ...t, isCompleted: !t.isCompleted, updatedAt: new Date().toISOString() }
                          : t
                      ),
                    }));
                  }}
                  className="mt-0.5 text-slate-400 hover:text-green-600 dark:hover:text-green-400 transition-colors cursor-pointer shrink-0"
                >
                  {task.isCompleted ? (
                    <CheckSquare className="w-5 h-5 text-green-600 dark:text-green-400" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      task.isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : ''
                    }`}
                  >
                    {task.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span style={{ color: getCategoryColor(task.categoryId) }} className="font-medium">
                      {getCategoryName(task.categoryId)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortDate(task.dueDate)}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        task.priority === 'High'
                          ? 'text-red-600 dark:text-red-400 font-medium'
                          : task.priority === 'Medium'
                          ? 'text-amber-600 dark:text-amber-400'
                          : ''
                      }
                    >
                      {task.priority} priority
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 no-print">
                <EditIconButton onClick={() => openEditModal({ kind: 'task', item: task })} />
                <DeleteIconButton onClick={() => setDeleteTarget({ kind: 'task', item: task })} />
              </div>
            </SwipeableRow>
          ))
        ) : subTab === 'todo' ? (
          filteredTodos.map((todo) => (
            <SwipeableRow
              key={todo.id}
              onClick={() => setDetail({ kind: 'todo', item: todo })}
              onEdit={() => openEditModal({ kind: 'todo', item: todo })}
              onDelete={() => setDeleteTarget({ kind: 'todo', item: todo })}
              className="px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={todo.isDone ? 'Mark not done' : 'Mark done'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeDb((prev) => ({
                      ...prev,
                      todos: prev.todos.map((t) =>
                        t.id === todo.id
                          ? { ...t, isDone: !t.isDone, updatedAt: new Date().toISOString() }
                          : t
                      ),
                    }));
                  }}
                  className="mt-0.5 text-slate-400 hover:text-green-600 dark:hover:text-green-400 transition-colors cursor-pointer shrink-0"
                >
                  {todo.isDone ? (
                    <CheckSquare className="w-5 h-5 text-green-600 dark:text-green-400" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      todo.isDone ? 'line-through text-slate-400 dark:text-slate-500' : ''
                    }`}
                  >
                    {todo.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span style={{ color: getCategoryColor(todo.categoryId) }} className="font-medium">
                      {getCategoryName(todo.categoryId)}
                    </span>
                    {todo.notes && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{todo.notes}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 no-print">
                <EditIconButton onClick={() => openEditModal({ kind: 'todo', item: todo })} />
                <DeleteIconButton onClick={() => setDeleteTarget({ kind: 'todo', item: todo })} />
              </div>
            </SwipeableRow>
          ))
        ) : subTab === 'passwords' ? (
          filteredPasswords.map((entry) => {
            const revealed = revealedIds.has(entry.id);
            return (
              <SwipeableRow
                key={entry.id}
                onClick={() => setDetail({ kind: 'password', item: entry })}
                onEdit={() => openEditModal({ kind: 'password', item: entry })}
                onDelete={() => setDeleteTarget({ kind: 'password', item: entry })}
                className="px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{entry.title}</p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span style={{ color: getCategoryColor(entry.categoryId) }} className="font-medium">
                      {getCategoryName(entry.categoryId)}
                    </span>
                    {entry.username && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{entry.username}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">
                      {revealed ? entry.password || '—' : '••••••••••'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0 no-print">
                  <button
                    type="button"
                    title={revealed ? 'Hide password' : 'Show password'}
                    aria-label={revealed ? 'Hide password' : 'Show password'}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleReveal(entry.id);
                    }}
                    className="inline-flex items-center justify-center w-9 h-9 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    title="Copy password"
                    aria-label="Copy password"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyText(entry.id, entry.password, 'Password');
                    }}
                    className="inline-flex items-center justify-center w-9 h-9 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    {copiedId === entry.id ? (
                      <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  <EditIconButton onClick={() => openEditModal({ kind: 'password', item: entry })} />
                  <DeleteIconButton onClick={() => setDeleteTarget({ kind: 'password', item: entry })} />
                </div>
              </SwipeableRow>
            );
          })
        ) : (
          filteredNotes.map((note) => (
            <SwipeableRow
              key={note.id}
              onClick={() => setDetail({ kind: 'note', item: note })}
              onEdit={() => openEditModal({ kind: 'note', item: note })}
              onDelete={() => setDeleteTarget({ kind: 'note', item: note })}
              className="px-4 py-4 flex items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold truncate">{note.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {note.content || 'Empty note'}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                  <span style={{ color: getCategoryColor(note.categoryId) }} className="font-medium">
                    {getCategoryName(note.categoryId)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Updated {formatShortDate(note.updatedAt)}</span>
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 no-print">
                <EditIconButton onClick={() => openEditModal({ kind: 'note', item: note })} />
                <DeleteIconButton onClick={() => setDeleteTarget({ kind: 'note', item: note })} />
              </div>
            </SwipeableRow>
          ))
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={editorOpen}
        title={`${editingId ? 'Edit' : 'Add'} ${
          subTab === 'task'
            ? 'Task'
            : subTab === 'todo'
            ? 'ToDo Item'
            : subTab === 'passwords'
            ? 'Password'
            : 'Note'
        }`}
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
              placeholder={subTab === 'passwords' ? 'Service or account name' : 'Title'}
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

            {subTab === 'task' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            )}

            {subTab === 'passwords' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Username / Email
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            )}
          </div>

          {subTab === 'task' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
            </div>
          )}

          {subTab === 'passwords' && (
            <>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Password
                  </label>
                  <button
                    type="button"
                    title="Generate Password"
                    aria-label="Generate Password"
                    onClick={() => setPassword(generateStrongPassword(18))}
                    className="inline-flex items-center justify-center w-8 h-8 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 bg-transparent rounded-md cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter or generate password"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {subTab === 'note' ? 'Note Content' : 'Notes'}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={subTab === 'note' ? 7 : 3}
              placeholder={subTab === 'note' ? 'Write your note...' : 'Optional details...'}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 resize-y leading-relaxed"
            />
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detail)}
        title={detail?.item.title ?? ''}
        onClose={() => setDetail(null)}
        footer={
          detail && (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1">
                <EditIconButton onClick={() => openEditModal(detail)} />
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
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Category</dt>
              <dd
                className="font-medium mt-0.5"
                style={{ color: getCategoryColor(detail.item.categoryId) }}
              >
                {getCategoryName(detail.item.categoryId)}
              </dd>
            </div>

            {detail.kind === 'task' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Due Date</dt>
                  <dd className="font-medium mt-0.5 tabular-nums">
                    {formatShortDate(detail.item.dueDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Priority</dt>
                  <dd className="font-medium mt-0.5">{detail.item.priority}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Status</dt>
                  <dd className="font-medium mt-0.5">
                    {detail.item.isCompleted ? 'Completed' : 'Open'}
                  </dd>
                </div>
              </div>
            )}

            {detail.kind === 'todo' && (
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="font-medium mt-0.5">
                  {detail.item.isDone ? 'Done' : 'Pending'}
                </dd>
              </div>
            )}

            {detail.kind === 'password' && (
              <div className="space-y-3">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Username</dt>
                  <dd className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="font-mono break-all">{detail.item.username || '—'}</span>
                    {detail.item.username && (
                      <button
                        type="button"
                        title="Copy Username"
                        aria-label="Copy Username"
                        onClick={() => copyText('user', detail.item.username, 'Username')}
                        className="inline-flex items-center justify-center w-8 h-8 text-blue-600 dark:text-blue-400 cursor-pointer shrink-0"
                      >
                        {copiedId === 'user' ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Password</dt>
                  <dd className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="font-mono break-all">{detail.item.password || '—'}</span>
                    {detail.item.password && (
                      <button
                        type="button"
                        title="Copy Password"
                        aria-label="Copy Password"
                        onClick={() => copyText('pwd', detail.item.password, 'Password')}
                        className="inline-flex items-center justify-center w-8 h-8 text-blue-600 dark:text-blue-400 cursor-pointer shrink-0"
                      >
                        {copiedId === 'pwd' ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    )}
                  </dd>
                </div>
                {detail.item.url && (
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">URL</dt>
                    <dd className="font-mono text-xs break-all mt-0.5">{detail.item.url}</dd>
                  </div>
                )}
              </div>
            )}

            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {detail.kind === 'note' ? 'Content' : 'Notes'}
              </dt>
              <dd className="mt-1 text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {detail.kind === 'note'
                  ? detail.item.content || 'No content provided.'
                  : detail.item.notes || 'No notes provided.'}
              </dd>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-400 tabular-nums">
              Updated {formatShortDate(detail.item.updatedAt)}
            </div>
          </dl>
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
        title="Delete Entry?"
        message={`Are you sure you want to delete "${deleteTarget?.item.title ?? ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
