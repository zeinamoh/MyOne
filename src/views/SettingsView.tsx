import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Sun,
  Moon,
  Monitor,
  Cloud,
  Database,
  Download,
  Upload,
  FileSpreadsheet,
  FileArchive,
  RotateCcw,
} from 'lucide-react';
import type {
  ImportTableKey,
  MyOneDatabase,
  SettingsTab,
  ThemeMode,
} from '../types/models';
import { SEED_DATABASE } from '../data/seedData';
import {
  downloadBlob,
  formatShortDate,
  generateBackupFilename,
  generateSqliteDump,
  IMPORT_TABLE_LABELS,
} from '../utils/database';
import {
  exportFullWorkbookXlsx,
  exportTableCsv,
  exportTableXlsx,
  parseSpreadsheetFile,
  type ParsedSpreadsheet,
} from '../utils/spreadsheet';
import { ConfirmDialog } from '../components/Modal';
import { ImportColumnMapperModal } from '../components/ImportColumnMapperModal';

const APP_ICON_SRC = '/src/assets/images/myone_app_icon_1797952619747.jpg';

interface SettingsViewProps {
  db: MyOneDatabase;
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
  onChangeDb: (updater: (prev: MyOneDatabase) => MyOneDatabase) => void;
  onBack: () => void;
  onToast: (message: string) => void;
}

export function SettingsView({
  db,
  themeMode,
  onThemeModeChange,
  onChangeDb,
  onBack,
  onToast,
}: SettingsViewProps) {
  const [tab, setTab] = useState<SettingsTab>('general');
  const [selectedExportTable, setSelectedExportTable] = useState<ImportTableKey>('tasks');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [parsedImport, setParsedImport] = useState<ParsedSpreadsheet | null>(null);
  const [importFilename, setImportFilename] = useState('');
  const [mapperOpen, setMapperOpen] = useState(false);

  const [restoreCandidate, setRestoreCandidate] = useState<MyOneDatabase | null>(null);
  const [restoreFilename, setRestoreFilename] = useState('');

  const restoreInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleBackupJson = () => {
    const now = new Date().toISOString();
    const snapshot: MyOneDatabase = {
      ...db,
      syncPreferences: { ...db.syncPreferences, lastLocalBackupAt: now },
    };
    downloadBlob(
      JSON.stringify(snapshot, null, 2),
      generateBackupFilename('json'),
      'application/json'
    );
    onChangeDb((prev) => ({
      ...prev,
      syncPreferences: { ...prev.syncPreferences, lastLocalBackupAt: now },
    }));
    onToast('Backup snapshot downloaded');
  };

  const handleBackupSql = () => {
    const dump = generateSqliteDump(db);
    downloadBlob(dump, generateBackupFilename('sql'), 'application/sql');
    onToast('SQLite3 .sql dump exported');
  };

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<MyOneDatabase>;
      if (!Array.isArray(parsed.tasks) && !Array.isArray(parsed.contacts) && !Array.isArray(parsed.categories)) {
        onToast('Invalid MyOne backup file');
        return;
      }
      setRestoreCandidate({
        schemaVersion: 1,
        categories: Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : structuredClone(SEED_DATABASE.categories),
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        todos: Array.isArray(parsed.todos) ? parsed.todos : [],
        passwords: Array.isArray(parsed.passwords) ? parsed.passwords : [],
        taskNotes: Array.isArray(parsed.taskNotes) ? parsed.taskNotes : [],
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
        ideas: Array.isArray(parsed.ideas) ? parsed.ideas : [],
        codes: Array.isArray(parsed.codes) ? parsed.codes : [],
        circuits: Array.isArray(parsed.circuits) ? parsed.circuits : [],
        syncPreferences: parsed.syncPreferences ?? db.syncPreferences,
      });
      setRestoreFilename(file.name);
    } catch {
      onToast('Could not read backup file');
    }
  };

  const handleImportSpreadsheetChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        onToast('No data rows found in selected file');
        return;
      }
      setParsedImport(parsed);
      setImportFilename(file.name);
      setMapperOpen(true);
    } catch {
      onToast('Unable to parse Excel/CSV file');
    }
  };

  const tableCounts = [
    { label: 'Categories', count: db.categories.length },
    { label: 'Tasks', count: db.tasks.length },
    { label: 'ToDo List', count: db.todos.length },
    { label: 'Passwords', count: db.passwords.length },
    { label: 'Notes', count: db.taskNotes.length },
    { label: 'Contacts', count: db.contacts.length },
    { label: 'Ideas', count: db.ideas.length },
    { label: 'Codes', count: db.codes.length },
    { label: 'Circuits', count: db.circuits.length },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          title="Back"
          aria-label="Back"
          className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/70 rounded-lg transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <h2 className="text-base font-semibold tracking-tight">Settings</h2>
        <div className="w-10" aria-hidden="true" />
      </div>

      {/* Settings Tabs */}
      <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl w-full sm:w-auto">
        {([
          { id: 'general', label: 'General' },
          { id: 'sync', label: 'Sync' },
          { id: 'database', label: 'Database' },
        ] as const).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex-1 sm:flex-initial px-5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.id
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          <div className="p-5 flex items-center gap-4">
            <img
              src={APP_ICON_SRC}
              alt="MyOne app icon"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-800"
            />
            <div className="min-w-0">
              <h3 className="text-base font-semibold">MyOne</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono truncate">
                Windows EXE icon: D:\App Icons\MyOne.png
              </p>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <p className="text-sm font-semibold">Theme Mode</p>
            <div className="flex items-center gap-2">
              {([
                { id: 'light', label: 'Light theme', icon: Sun },
                { id: 'dark', label: 'Dark theme', icon: Moon },
                { id: 'system', label: 'System theme', icon: Monitor },
              ] as const).map((option) => {
                const Icon = option.icon;
                const active = themeMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    title={option.label}
                    aria-label={option.label}
                    onClick={() => onThemeModeChange(option.id)}
                    className={`inline-flex items-center justify-center w-11 h-11 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 space-y-2.5 text-sm">
            <p className="font-semibold">Local SQLite3 Storage Paths (Flutter Build)</p>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-200">Windows:</span>{' '}
                <code className="font-mono">&lt;exe_dir&gt;\myone.sqlite</code> (via{' '}
                <code className="font-mono">Platform.resolvedExecutable</code>)
              </p>
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-200">Android:</span>{' '}
                <code className="font-mono">&lt;app_documents&gt;/myone.sqlite</code> (via{' '}
                <code className="font-mono">path_provider</code>)
              </p>
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-200">Window Startup:</span>{' '}
                Centered automatically via <code className="font-mono">window_manager</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'sync' && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Cloud className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold">Google Drive Sync</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
                  Not linked. In the compiled Flutter app, signing in with{' '}
                  <code className="font-mono">google_sign_in</code> and{' '}
                  <code className="font-mono">googleapis</code> uploads and merges{' '}
                  <code className="font-mono">myone.sqlite</code> between Windows and Android.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onToast('Google Drive OAuth linking requires enabling Drive credentials for your target project.')
              }
              className="px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Link Google Drive
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Auto-Sync on App Close</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Upload local SQLite database snapshot automatically when closing MyOne.
                </p>
              </div>
              <input
                type="checkbox"
                checked={db.syncPreferences.syncOnClose}
                onChange={(e) =>
                  onChangeDb((prev) => ({
                    ...prev,
                    syncPreferences: { ...prev.syncPreferences, syncOnClose: e.target.checked },
                  }))
                }
                aria-label="Auto-Sync on App Close"
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Periodic Sync Interval
                </label>
                <select
                  value={db.syncPreferences.autoSyncIntervalMinutes}
                  onChange={(e) =>
                    onChangeDb((prev) => ({
                      ...prev,
                      syncPreferences: {
                        ...prev.syncPreferences,
                        autoSyncIntervalMinutes: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value={0}>Manual only</option>
                  <option value={5}>Every 5 minutes</option>
                  <option value={15}>Every 15 minutes</option>
                  <option value={30}>Every 30 minutes</option>
                  <option value={60}>Every hour</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Startup Merge Strategy
                </label>
                <select
                  value={db.syncPreferences.mergeStrategy}
                  onChange={(e) =>
                    onChangeDb((prev) => ({
                      ...prev,
                      syncPreferences: {
                        ...prev.syncPreferences,
                        mergeStrategy: e.target.value as MyOneDatabase['syncPreferences']['mergeStrategy'],
                      },
                    }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="newest_wins">Merge by newest timestamp</option>
                  <option value="cloud_overwrites">Cloud version replaces local</option>
                  <option value="local_overwrites">Local version replaces cloud</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'database' && (
        <div className="space-y-4">
          {/* Record Counts */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <h3 className="text-sm font-semibold">Local Record Summary</h3>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-3">
              {tableCounts.map((item) => (
                <div key={item.label} className="space-y-0.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                  <p className="text-xl font-semibold tabular-nums">{item.count}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-4 tabular-nums">
              Last local backup:{' '}
              {db.syncPreferences.lastLocalBackupAt
                ? formatShortDate(db.syncPreferences.lastLocalBackupAt)
                : 'Not yet created'}
            </p>
          </div>

          {/* Backup & Restore */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            <div className="px-5 py-4">
              <h3 className="text-sm font-semibold">Backup &amp; Restore</h3>
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Backup Snapshot (.json)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Download full local database snapshot</p>
              </div>
              <button
                type="button"
                title="Backup Snapshot (.json)"
                aria-label="Backup Snapshot (.json)"
                onClick={handleBackupJson}
                className="inline-flex items-center justify-center w-10 h-10 text-slate-700 dark:text-slate-200 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
              >
                <Download className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">SQLite Dump (.sql)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Export SQLite3-compatible schema and inserts</p>
              </div>
              <button
                type="button"
                title="SQLite Dump (.sql)"
                aria-label="SQLite Dump (.sql)"
                onClick={handleBackupSql}
                className="inline-flex items-center justify-center w-10 h-10 text-slate-700 dark:text-slate-200 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
              >
                <Database className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Restore Backup</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Load a saved .json snapshot file</p>
              </div>
              <button
                type="button"
                title="Restore Backup"
                aria-label="Restore Backup"
                onClick={() => restoreInputRef.current?.click()}
                className="inline-flex items-center justify-center w-10 h-10 text-slate-700 dark:text-slate-200 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
              >
                <Upload className="w-5 h-5" aria-hidden="true" />
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFileChange}
                className="hidden"
              />
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Export App Files (.zip)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Download full MyOne source bundle (Web, Flutter, docs, assets)</p>
              </div>
              <a
                href="/myone-app-files.zip"
                download="myone-app-files.zip"
                title="Download App Files (.zip)"
                aria-label="Download App Files (.zip)"
                onClick={() => onToast('Downloading myone-app-files.zip')}
                className="inline-flex items-center justify-center w-10 h-10 text-blue-600 dark:text-blue-400 bg-transparent hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg cursor-pointer shrink-0"
              >
                <FileArchive className="w-5 h-5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Import / Export Excel & CSV */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            <div className="px-5 py-4">
              <h3 className="text-sm font-semibold">Import &amp; Export (Excel &amp; CSV)</h3>
            </div>

            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Export Full Workbook (.xlsx)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">All tables as separate Excel sheets</p>
              </div>
              <button
                type="button"
                title="Export Full Workbook (.xlsx)"
                aria-label="Export Full Workbook (.xlsx)"
                onClick={() => {
                  exportFullWorkbookXlsx(db);
                  onToast('Excel workbook exported');
                }}
                className="inline-flex items-center justify-center w-10 h-10 text-blue-600 dark:text-blue-400 bg-transparent hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Import Excel / CSV (Map Columns)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Map spreadsheet columns to database fields</p>
              </div>
              <button
                type="button"
                title="Import Excel or CSV"
                aria-label="Import Excel or CSV"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center justify-center w-10 h-10 text-slate-700 dark:text-slate-200 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
              >
                <Upload className="w-5 h-5" aria-hidden="true" />
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,text/csv"
                onChange={handleImportSpreadsheetChange}
                className="hidden"
              />
            </div>

            <div className="px-5 py-3.5 flex flex-wrap items-center gap-2.5">
              <select
                value={selectedExportTable}
                onChange={(e) => setSelectedExportTable(e.target.value as ImportTableKey)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {(Object.keys(IMPORT_TABLE_LABELS) as ImportTableKey[]).map((key) => (
                  <option key={key} value={key}>
                    {IMPORT_TABLE_LABELS[key]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  exportTableXlsx(db, selectedExportTable);
                  onToast(`${IMPORT_TABLE_LABELS[selectedExportTable]} exported (.xlsx)`);
                }}
                className="px-3.5 py-2 text-sm font-medium border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                .xlsx
              </button>
              <button
                type="button"
                onClick={() => {
                  exportTableCsv(db, selectedExportTable);
                  onToast(`${IMPORT_TABLE_LABELS[selectedExportTable]} exported (.csv)`);
                }}
                className="px-3.5 py-2 text-sm font-medium border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                .csv
              </button>
            </div>
          </div>

          {/* Reset */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">Reset Sample Data</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Restore default starter records in this browser session.
              </p>
            </div>
            <button
              type="button"
              title="Reset Sample Data"
              aria-label="Reset Sample Data"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center justify-center w-10 h-10 text-red-600 dark:text-red-400 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <ImportColumnMapperModal
        open={mapperOpen}
        onClose={() => setMapperOpen(false)}
        parsed={parsedImport}
        filename={importFilename}
        db={db}
        onImport={(updater, count, label) => {
          onChangeDb(updater);
          onToast(`Imported ${count} row(s) into ${label}`);
        }}
      />

      <ConfirmDialog
        open={Boolean(restoreCandidate)}
        title="Restore Backup?"
        message={`Replace all current local records with the snapshot from "${restoreFilename}"?`}
        confirmLabel="Restore"
        onCancel={() => setRestoreCandidate(null)}
        onConfirm={() => {
          if (restoreCandidate) {
            onChangeDb(() => restoreCandidate);
            onToast('Database restored from backup');
          }
          setRestoreCandidate(null);
        }}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Data?"
        message="This will replace your current local entries with the initial MyOne sample dataset."
        confirmLabel="Reset"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          onChangeDb(() => structuredClone(SEED_DATABASE));
          setResetConfirmOpen(false);
          onToast('Sample data restored');
        }}
      />
    </div>
  );
}
