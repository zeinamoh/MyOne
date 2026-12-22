/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Users,
  Lightbulb,
  Code2,
  Cpu,
  Settings,
} from 'lucide-react';
import type { MainTab, MyOneDatabase, ThemeMode } from './types/models';
import {
  loadDatabase,
  loadThemeMode,
  saveDatabase,
  saveThemeMode,
} from './utils/database';
import { TasksView } from './views/TasksView';
import { ContactsView } from './views/ContactsView';
import { IdeasView } from './views/IdeasView';
import { CodesView } from './views/CodesView';
import { CircuitsView } from './views/CircuitsView';
import { SettingsView } from './views/SettingsView';

const APP_ICON_SRC = '/src/assets/images/myone_app_icon_1797952619747.jpg';

const NAV_ITEMS: {
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'ideas', label: 'Ideas', icon: Lightbulb },
  { id: 'codes', label: 'Codes', icon: Code2 },
  { id: 'circuit', label: 'Circuit', icon: Cpu },
];

export default function App() {
  const [db, setDb] = useState<MyOneDatabase>(() => loadDatabase());
  const [activeTab, setActiveTab] = useState<MainTab>('tasks');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [toast, setToast] = useState<string | null>(null);

  // Sync localStorage on changes
  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  // Apply ThemeMode to <html> class
  useEffect(() => {
    saveThemeMode(themeMode);
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldDark =
        themeMode === 'dark' || (themeMode === 'system' && media.matches);
      root.classList.toggle('dark', shouldDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [themeMode]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2600);
  };

  const handleChangeDb = (updater: (prev: MyOneDatabase) => MyOneDatabase) => {
    setDb((prev) => updater(prev));
  };

  const activeNav = NAV_ITEMS.find((i) => i.id === activeTab)!;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Main Screen Header — brand left, Settings icon top-right */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <img
              src={APP_ICON_SRC}
              alt="MyOne"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover shrink-0"
            />
            <span className="text-base font-bold tracking-tight whitespace-nowrap shrink-0">
              MyOne
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Settings"
              title="Settings"
              className={`inline-flex items-center justify-center w-10 h-10 rounded-lg transition-colors cursor-pointer ${
                settingsOpen
                  ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Settings className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        {!settingsOpen && (
          <div className="mb-4 no-print">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {activeNav.label}
            </h1>
          </div>
        )}

        {settingsOpen ? (
          <SettingsView
            db={db}
            themeMode={themeMode}
            onThemeModeChange={setThemeMode}
            onChangeDb={handleChangeDb}
            onBack={() => setSettingsOpen(false)}
            onToast={showToast}
          />
        ) : activeTab === 'tasks' ? (
          <TasksView db={db} onChangeDb={handleChangeDb} onToast={showToast} />
        ) : activeTab === 'contacts' ? (
          <ContactsView db={db} onChangeDb={handleChangeDb} onToast={showToast} />
        ) : activeTab === 'ideas' ? (
          <IdeasView db={db} onChangeDb={handleChangeDb} onToast={showToast} />
        ) : activeTab === 'codes' ? (
          <CodesView db={db} onChangeDb={handleChangeDb} onToast={showToast} />
        ) : (
          <CircuitsView db={db} onChangeDb={handleChangeDb} onToast={showToast} />
        )}
      </main>

      {/* Toast Notice */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg shadow-lg whitespace-nowrap no-print"
        >
          {toast}
        </div>
      )}

      {/* Bottom Navigation Bar (Windows/Desktop & Android/Mobile) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 no-print"
      >
        <div className="max-w-5xl mx-auto h-full grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = !settingsOpen && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setSettingsOpen(false);
                  setActiveTab(item.id);
                }}
                className={`flex items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className={`w-[22px] h-[22px] ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
