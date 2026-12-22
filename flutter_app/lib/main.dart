import 'dart:io';

import 'package:flutter/material.dart';
import 'package:window_manager/window_manager.dart';

import 'database/app_database.dart';
import 'theme/app_theme.dart';

late final AppDatabase appDb;

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  appDb = AppDatabase();

  if (Platform.isWindows) {
    await windowManager.ensureInitialized();
    const windowOptions = WindowOptions(
      size: Size(1180, 760),
      minimumSize: Size(760, 560),
      center: true,
      title: 'MyOne',
      backgroundColor: Colors.transparent,
    );
    windowManager.waitUntilReadyToShow(windowOptions, () async {
      await windowManager.center();
      await windowManager.show();
      await windowManager.focus();
    });
  }

  runApp(const MyOneApp());
}

class MyOneApp extends StatefulWidget {
  const MyOneApp({super.key});

  @override
  State<MyOneApp> createState() => _MyOneAppState();
}

class _MyOneAppState extends State<MyOneApp> {
  ThemeMode _themeMode = ThemeMode.system;

  void _setThemeMode(ThemeMode mode) {
    setState(() => _themeMode = mode);
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'MyOne',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: _themeMode,
      home: MainShell(
        themeMode: _themeMode,
        onThemeModeChanged: _setThemeMode,
      ),
    );
  }
}

class MainShell extends StatefulWidget {
  final ThemeMode themeMode;
  final ValueChanged<ThemeMode> onThemeModeChanged;

  const MainShell({
    super.key,
    required this.themeMode,
    required this.onThemeModeChanged,
  });

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _selectedIndex = 0;

  static const _titles = ['Tasks', 'Contacts', 'Ideas', 'Codes', 'Circuit'];

  void _openSettings() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => SettingsScreen(
          themeMode: widget.themeMode,
          onThemeModeChanged: widget.onThemeModeChanged,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          'MyOne · ${_titles[_selectedIndex]}',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.settings_outlined),
            tooltip: 'Settings',
            onPressed: _openSettings,
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: IndexedStack(
        index: _selectedIndex,
        children: const [
          Center(child: Text('Tasks (Task / ToDo List / Passwords / Note)')),
          Center(child: Text('Contacts (Native Android sync + CRUD)')),
          Center(child: Text('Ideas (Quick Notes + Categories + CRUD)')),
          Center(child: Text('Codes (C++ Syntax Highlighting + Categories + CRUD)')),
          Center(child: Text('Circuit (Image / Camera + Categories + Description)')),
        ],
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        showSelectedLabels: false,
        showUnselectedLabels: false,
        onTap: (index) => setState(() => _selectedIndex = index),
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.check_box_outlined), label: 'Tasks', tooltip: 'Tasks'),
          BottomNavigationBarItem(icon: Icon(Icons.contacts_outlined), label: 'Contacts', tooltip: 'Contacts'),
          BottomNavigationBarItem(icon: Icon(Icons.lightbulb_outline), label: 'Ideas', tooltip: 'Ideas'),
          BottomNavigationBarItem(icon: Icon(Icons.code), label: 'Codes', tooltip: 'Codes'),
          BottomNavigationBarItem(icon: Icon(Icons.memory_outlined), label: 'Circuit', tooltip: 'Circuit'),
        ],
      ),
    );
  }
}

class SettingsScreen extends StatelessWidget {
  final ThemeMode themeMode;
  final ValueChanged<ThemeMode> onThemeModeChanged;

  const SettingsScreen({
    super.key,
    required this.themeMode,
    required this.onThemeModeChanged,
  });

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Settings'),
          bottom: const TabBar(
            tabs: [
              Tab(text: 'General'),
              Tab(text: 'Sync'),
              Tab(text: 'Database'),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            ListView(
              padding: const EdgeInsets.all(20),
              children: [
                const Text('Appearance', style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 12),
                SegmentedButton<ThemeMode>(
                  segments: const [
                    ButtonSegment(value: ThemeMode.light, label: Text('Light')),
                    ButtonSegment(value: ThemeMode.dark, label: Text('Dark')),
                    ButtonSegment(value: ThemeMode.system, label: Text('System')),
                  ],
                  selected: {themeMode},
                  onSelectionChanged: (values) => onThemeModeChanged(values.first),
                ),
              ],
            ),
            const Center(child: Text('Google Drive Auto-Sync Configuration')),
            const Center(child: Text('SQLite Backup, Restore, Excel & CSV Mapping')),
          ],
        ),
      ),
    );
  }
}
