export type MainTab = 'tasks' | 'contacts' | 'ideas' | 'codes' | 'circuit';
export type TasksSubTab = 'task' | 'todo' | 'passwords' | 'note';
export type ThemeMode = 'light' | 'dark' | 'system';
export type SettingsTab = 'general' | 'sync' | 'database';
export type PriorityLevel = 'Low' | 'Medium' | 'High';

export interface Category {
  id: string;
  name: string;
  colorHex: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  categoryId: string;
  dueDate: string;
  priority: PriorityLevel;
  isCompleted: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TodoItem {
  id: string;
  title: string;
  categoryId: string;
  isDone: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordEntry {
  id: string;
  title: string;
  username: string;
  password: string;
  url: string;
  categoryId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskNote {
  id: string;
  title: string;
  categoryId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  notes: string;
  deviceContactId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IdeaItem {
  id: string;
  title: string;
  categoryId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CodeSnippet {
  id: string;
  title: string;
  categoryId: string;
  language: string;
  description: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

export interface CircuitItem {
  id: string;
  title: string;
  categoryId: string;
  description: string;
  imageDataUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyncPreferences {
  autoSyncIntervalMinutes: number;
  syncOnClose: boolean;
  mergeStrategy: 'newest_wins' | 'cloud_overwrites' | 'local_overwrites';
  lastLocalBackupAt: string | null;
}

export interface MyOneDatabase {
  schemaVersion: number;
  categories: Category[];
  tasks: TaskItem[];
  todos: TodoItem[];
  passwords: PasswordEntry[];
  taskNotes: TaskNote[];
  contacts: ContactItem[];
  ideas: IdeaItem[];
  codes: CodeSnippet[];
  circuits: CircuitItem[];
  syncPreferences: SyncPreferences;
}

export type ImportTableKey =
  | 'tasks'
  | 'todos'
  | 'passwords'
  | 'taskNotes'
  | 'contacts'
  | 'ideas'
  | 'codes'
  | 'circuits';

export interface TableFieldDef {
  key: string;
  label: string;
  required?: boolean;
}
