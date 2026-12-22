import type { MyOneDatabase } from '../types/models';

const now = new Date().toISOString();
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const datePlus = (n: number) =>
  new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const SEED_DATABASE: MyOneDatabase = {
  schemaVersion: 1,
  categories: [
    {
      id: 'cat-work',
      name: 'Work',
      colorHex: '#2563EB',
      createdAt: daysAgo(12),
      updatedAt: daysAgo(12),
    },
    {
      id: 'cat-personal',
      name: 'Personal',
      colorHex: '#16A34A',
      createdAt: daysAgo(12),
      updatedAt: daysAgo(12),
    },
    {
      id: 'cat-finance',
      name: 'Finance',
      colorHex: '#D97706',
      createdAt: daysAgo(10),
      updatedAt: daysAgo(10),
    },
    {
      id: 'cat-dev',
      name: 'Development',
      colorHex: '#7C3AED',
      createdAt: daysAgo(9),
      updatedAt: daysAgo(9),
    },
  ],
  tasks: [
    {
      id: 'task-1',
      title: 'Finalize quarterly budget workbook',
      categoryId: 'cat-finance',
      dueDate: datePlus(2),
      priority: 'High',
      isCompleted: false,
      notes: 'Verify Q4 hardware renewals and cloud hosting invoices before exporting PDF summary.',
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
    },
    {
      id: 'task-2',
      title: 'Package Windows build with MyOne.png icon',
      categoryId: 'cat-dev',
      dueDate: datePlus(5),
      priority: 'Medium',
      isCompleted: false,
      notes: 'Confirm myone.sqlite is written next to the .exe binary and window launches centered.',
      createdAt: daysAgo(3),
      updatedAt: now,
    },
    {
      id: 'task-3',
      title: 'Renew domain registration certificates',
      categoryId: 'cat-work',
      dueDate: datePlus(10),
      priority: 'Low',
      isCompleted: true,
      notes: 'Completed renewal for primary workspace domain and archived receipt.',
      createdAt: daysAgo(8),
      updatedAt: daysAgo(2),
    },
  ],
  todos: [
    {
      id: 'todo-1',
      title: 'Review Android contact import permissions',
      categoryId: 'cat-dev',
      isDone: false,
      notes: 'Test read-only prompt flow on physical device.',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      id: 'todo-2',
      title: 'Pick up HDMI 2.1 adapter cable',
      categoryId: 'cat-personal',
      isDone: false,
      notes: 'Braided 2m cable for secondary desktop monitor.',
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      id: 'todo-3',
      title: 'Export monthly tax backup to Excel',
      categoryId: 'cat-finance',
      isDone: true,
      notes: 'Stored copy in encrypted local drive.',
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
    },
  ],
  passwords: [
    {
      id: 'pwd-1',
      title: 'Home Router Admin (Example)',
      username: 'admin',
      password: 'Example!ChangeMe94',
      url: 'http://192.168.1.1',
      categoryId: 'cat-personal',
      notes: 'Sample entry — replace with your actual router login.',
      createdAt: daysAgo(11),
      updatedAt: daysAgo(11),
    },
    {
      id: 'pwd-2',
      title: 'CI Build Server (Example)',
      username: 'release-bot',
      password: 'Demo#RunnerKey721',
      url: 'https://ci.example.local',
      categoryId: 'cat-dev',
      notes: 'Sample credential for local build pipeline testing.',
      createdAt: daysAgo(7),
      updatedAt: daysAgo(3),
    },
    {
      id: 'pwd-3',
      title: 'Office Accounting Portal (Example)',
      username: 'accounts@example.com',
      password: 'Ledger_Demo_2026!',
      url: 'https://billing.example.com',
      categoryId: 'cat-finance',
      notes: 'Sample portal entry — update before real use.',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(6),
    },
  ],
  taskNotes: [
    {
      id: 'tnote-1',
      title: 'Windows release checklist',
      categoryId: 'cat-dev',
      content:
        'Verify myone.sqlite resides next to the EXE, confirm centered launch on dual monitors, and test offline backup restore before tagging the build.',
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: 'tnote-2',
      title: 'Bench power supply calibration notes',
      categoryId: 'cat-work',
      content:
        'Check 3.3V and 5V rails under 250mA load with multimeter before connecting microcontroller prototype boards.',
      createdAt: daysAgo(2),
      updatedAt: now,
    },
  ],
  contacts: [
    {
      id: 'ct-1',
      name: 'Nadia Hassan',
      phone: '+1 (415) 555-0148',
      email: 'nadia.hassan@northbridge.example',
      company: 'Northbridge Systems',
      notes: 'Lead embedded firmware reviewer. Prefers morning sync calls.',
      createdAt: daysAgo(10),
      updatedAt: daysAgo(2),
    },
    {
      id: 'ct-2',
      name: 'Daniel Kowalski',
      phone: '+1 (312) 555-0192',
      email: 'd.kowalski@harborline.example',
      company: 'Harborline Logistics',
      notes: 'Account coordinator for hardware shipments and warranties.',
      createdAt: daysAgo(8),
      updatedAt: daysAgo(5),
    },
    {
      id: 'ct-3',
      name: 'Priya Subramanian',
      phone: '+1 (206) 555-0174',
      email: 'priya@clearviewstudio.example',
      company: 'Clearview Studio',
      notes: 'UI icon designer overseeing high-DPI Windows asset specs.',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(1),
    },
  ],
  ideas: [
    {
      id: 'idea-1',
      title: 'Incremental SQLite delta backups',
      categoryId: 'cat-dev',
      content:
        'Instead of uploading the entire SQLite file on every interval, compute a SHA-256 hash of myone.sqlite first. Skip uploads when unchanged and keep the last 5 rolling snapshots on Google Drive.',
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
    },
    {
      id: 'idea-2',
      title: 'Keyboard shortcuts for Windows desktop',
      categoryId: 'cat-work',
      content:
        'Add Ctrl+N for quick entry in the active tab, Ctrl+F to focus search, Ctrl+P to open print preview, and Ctrl+, to jump directly into Settings.',
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      id: 'idea-3',
      title: 'Encrypted password export option',
      categoryId: 'cat-personal',
      content:
        'Offer an optional AES-256-GCM passphrase wrapper whenever exporting the Passwords table to CSV or Excel so files stay protected outside MyOne.',
      createdAt: daysAgo(2),
      updatedAt: now,
    },
  ],
  codes: [
    {
      id: 'code-1',
      title: 'RAII File Handle Wrapper',
      categoryId: 'cat-dev',
      language: 'cpp',
      description: 'Safe C++17 scoped wrapper around std::FILE* with move semantics.',
      code: `#include <cstdio>
#include <stdexcept>
#include <string>

class ScopedFile {
public:
  explicit ScopedFile(const std::string& path, const char* mode)
      : handle_(std::fopen(path.c_str(), mode)) {
    if (!handle_) {
      throw std::runtime_error("Failed to open file: " + path);
    }
  }

  ~ScopedFile() {
    if (handle_) {
      std::fclose(handle_);
    }
  }

  ScopedFile(const ScopedFile&) = delete;
  ScopedFile& operator=(const ScopedFile&) = delete;

  ScopedFile(ScopedFile&& other) noexcept : handle_(other.handle_) {
    other.handle_ = nullptr;
  }

  std::FILE* get() const noexcept { return handle_; }

private:
  std::FILE* handle_ = nullptr;
};`,
      createdAt: daysAgo(6),
      updatedAt: daysAgo(1),
    },
    {
      id: 'code-2',
      title: 'Thread-Safe Bounded Queue',
      categoryId: 'cat-work',
      language: 'cpp',
      description: 'Producer-consumer queue using std::mutex and std::condition_variable.',
      code: `#include <condition_variable>
#include <mutex>
#include <queue>

template <typename T>
class BoundedQueue {
public:
  explicit BoundedQueue(std::size_t capacity) : capacity_(capacity) {}

  void push(T item) {
    std::unique_lock<std::mutex> lock(mutex_);
    not_full_.wait(lock, [&] { return queue_.size() < capacity_; });
    queue_.push(std::move(item));
    not_empty_.notify_one();
  }

  T pop() {
    std::unique_lock<std::mutex> lock(mutex_);
    not_empty_.wait(lock, [&] { return !queue_.empty(); });
    T value = std::move(queue_.front());
    queue_.pop();
    not_full_.notify_one();
    return value;
  }

private:
  std::size_t capacity_;
  std::queue<T> queue_;
  std::mutex mutex_;
  std::condition_variable not_empty_;
  std::condition_variable not_full_;
};`,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
  ],
  circuits: [
    {
      id: 'cir-1',
      title: 'Proto-Board v1.0 Microcontroller PCB',
      categoryId: 'cat-dev',
      description:
        'ATmega328P-AU prototype board with LM1117-3.3 voltage regulator, ISP programming header (JP1), USB breakout header (JP2), and screw terminal VIN/GND input.',
      imageDataUrl: '/src/assets/images/sample_circuit_board_1797961035437.jpg',
      createdAt: daysAgo(2),
      updatedAt: now,
    },
  ],
  syncPreferences: {
    autoSyncIntervalMinutes: 15,
    syncOnClose: true,
    mergeStrategy: 'newest_wins',
    lastLocalBackupAt: null,
  },
};
