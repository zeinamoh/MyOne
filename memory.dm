# MyOne — Project Memory (`memory.dm`)

> Living specification capturing every requirement, UI rule, database constraint, and architectural decision for **MyOne**.

## 1. Identity & Branding
- **App Name:** `MyOne`
- **Desktop EXE Icon Path (Flutter Windows):** `D:\App Icons\MyOne.png`
- **Target Platforms:** Windows Desktop & Android Mobile (Flutter/Dart reference architecture) + Live interactive Web preview.
- **Window Management (Windows):** Start perfectly centered on screen via `window_manager`.

## 2. Database, Sync & Data Management Architecture
- **Local Engine:** `drift` + `sqlite3` (`sqlite3_flutter_libs`).
- **Windows Database Path:** Same directory as the `.exe` binary using `path.dirname(Platform.resolvedExecutable)` + `myone.sqlite`.
- **Android Database Path:** Standard application documents directory via `getApplicationDocumentsDirectory()` + `myone.sqlite`.
- **Schema Tables:**
  1. `categories` — `id`, `name`, `colorHex`, `createdAt`, `updatedAt`
  2. `tasks` — `id`, `title`, `categoryId` (FK), `dueDate`, `priority`, `isCompleted`, `notes`, `createdAt`, `updatedAt`
  3. `todo_items` — `id`, `title`, `categoryId` (FK), `isDone`, `notes`, `createdAt`, `updatedAt`
  4. `password_entries` — `id`, `title`, `username`, `password`, `url`, `categoryId` (FK), `notes`, `createdAt`, `updatedAt`
  5. `task_notes` — `id`, `title`, `categoryId` (FK), `content`, `createdAt`, `updatedAt`
  6. `contacts` — `id`, `name`, `phone`, `email`, `company`, `notes`, `deviceContactId` (nullable, Android `flutter_contacts`), `createdAt`, `updatedAt`
  7. `ideas` — `id`, `title`, `categoryId` (FK), `content`, `createdAt`, `updatedAt`
  8. `code_snippets` — `id`, `title`, `categoryId` (FK), `language` (default `cpp`), `description`, `code`, `createdAt`, `updatedAt`
  9. `circuits` — `id`, `title`, `categoryId` (FK), `description`, `imagePath`/`imageDataUrl`, `createdAt`, `updatedAt`
  10. `sync_metadata` — `id`, `lastSyncedAt`, `remoteFileId`, `remoteModifiedTime`, `autoSyncIntervalMinutes`, `syncOnClose`, `mergeStrategy`
- **Cloud Sync (Settings -> Sync Tab):**
  - Google Drive integration (`google_sign_in` + `googleapis`).
  - Auto-sync: upload local SQLite snapshot on app close and periodic intervals; download/merge on app start if cloud file is newer.
  - Conflict resolution: compare UTC `updatedAt` timestamps and keep newest record per table/id (plus full-DB restore option).
- **Database Management (Settings -> Database Tab):**
  - Manual **Backup / Restore** of local database snapshot (`.sqlite` in Flutter; JSON/SQL snapshot in Web preview).
  - **Export** to Excel (`.xlsx`) and CSV (`.csv`).
  - **Import with Column Mapping**: load `.xlsx` or `.csv`, preview source headers + sample values, map each column to a target database field (or Skip), review preview rows, then confirm import.

## 3. General UI / UX Rules
- **Theme:** Modern, clean interface supporting **Light** and **Dark** themes (`ThemeMode`) with dynamic color adaptation.
- **Navigation:** **Bottom Navigation Bar** on both Windows and Android (and responsive web preview).
  - Items: `Tasks`, `Contacts`, `Ideas`, `Codes`, `Circuit`.
- **Main Screen Header:** Top right MUST include a **Settings** icon button.
- **Strict Action Button Styling:**
  - **All Icons Without Text:** All icon controls (Add, Edit, Delete, PDF, Print, Categories, Device Sync, Bottom Navigation Bar tabs, Back, Theme switcher, Password Generate, Backup/Restore/Export/Import/Reset icons, and swipe reveal indicators) render **icon-only without text**, with `title` tooltips and `aria-label` attributes for accessibility.
  - **Add Button:** Bold **Green** Plus icon only. **NO text, NO background fill.**
  - **Edit Button:** Filled **Blue** icon only. **NO text, NO background fill.**
  - **Delete Button:** Filled **Red** icon only. **NO text, NO background fill.**
- **List Row Interactions:**
  - **Swipe Left:** Reveals **red background with delete icon** and triggers Delete (with confirmation).
  - **Swipe Right:** Reveals **blue background with edit icon** and triggers Edit.
  - **Hover (Desktop/Windows):** Subtle row background highlight on mouse hover.
  - **Single Click:** Opens a detailed view modal for the selected record.
- **Global Actions (PDF & Print):**
  - Every data section (`Tasks`, `Contacts`, `Ideas`, `Codes`) exposes **Generate PDF** and **Print** actions.
  - Clean, printable layout (`pdf` + `printing` in Flutter; `jspdf` + `jspdf-autotable` + print CSS in Web preview).

## 4. Section Requirements
1. **Tasks:**
   - Top sub-menu (`SegmentedButton` / segmented control): **Task**, **ToDo List**, **Passwords**, **Note**.
   - On Android / mobile viewports, the Tasks sub-menu items display **icons only without text** (with tooltips and accessibility labels).
   - Every item belongs to a **Category**.
   - Full **Category Manager** (CRUD) accessible directly from the Tasks section and via an icon button positioned directly to the right of the **Category** field inside every Add/Edit modal (`Tasks`, `ToDo List`, `Passwords`, `Note`, `Ideas`, `Codes`, `Circuit`).
   - Search bar + category filter.
   - Password entries include visibility toggle, copy action, and password generator.
2. **Contacts:**
   - Full CRUD (Add, Edit, Delete).
   - Robust live Search bar.
   - Android: link/import native device contacts via `flutter_contacts` (Web Contact Picker API fallback where supported).
3. **Ideas:**
   - Full CRUD simple note-taking section.
   - Every item belongs to a **Category** with category filter bar and Category Manager access.
   - Robust live Search bar.
4. **Codes:**
   - Full CRUD snippet manager.
   - Every snippet belongs to a **Category** with category filter bar and Category Manager access.
   - Robust live Search bar.
   - **C++ Syntax Highlighting** when viewing AND typing (`flutter_highlight` / `code_text_field` in Flutter; `highlight.js` live overlay in Web preview).
5. **Circuit:**
   - Full CRUD circuit documentation section (replacing Coming Soon).
   - Add image from file/gallery OR capture directly from camera (`image_picker` in Flutter; `getUserMedia` live camera modal + mobile `capture="environment"` fallback in Web preview).
   - Every circuit belongs to a **Category** and includes a **Description**, search bar, category filter, PDF export, and print support.

## 5. Architecture Notes (Hybrid Repo)
- The live interactive preview runs as a React + Vite + TypeScript + Tailwind v4 app inside `/src/`.
- Flutter project reference files are maintained in the repository root (`pubspec.yaml`, `memory.dm`, `progress.dm`) and `/flutter_app/` (`lib/main.dart`, `lib/database/app_database.dart`, `lib/theme/app_theme.dart`).
- Never mix unverified fake API tokens or mock cloud sign-ins in the Google Drive Sync tab.
