import { useRef, useState } from 'react';
import {
  Download,
  Upload,
  Trash2,
  FileJson,
  FileSpreadsheet,
  Sun,
  Moon,
  Settings as SettingsIcon,
} from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useTheme } from '@/context/ThemeContext';
import { Card, PageHeader } from '@/components/Shell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { exportJSON, entriesToCSV, download, importJSON } from '@/lib/storage';

export function Settings() {
  const { data, importData, clearAll } = useData();
  const { theme, toggle } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<{ text: string } | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const flash = (m: string) => {
    setMessage(m);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleExportJSON = () => {
    download('timeloom-backup.json', exportJSON(data), 'application/json');
    flash('Exported JSON backup.');
  };

  const handleExportCSV = () => {
    download('timeloom-entries.csv', entriesToCSV(data.entries, data.categories), 'text/csv');
    flash('Exported CSV file.');
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result);
      try {
        importJSON(text);
        setImportMode({ text });
      } catch {
        flash('Could not read that file. Make sure it is a valid TimeLoom JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Back up, restore, and manage your data." />

      {message && (
        <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          {message}
        </div>
      )}

      <div className="space-y-5">
        {/* Theme */}
        <Card>
          <h3 className="mb-1 flex items-center gap-2 text-base font-semibold">
            <SettingsIcon className="h-4 w-4 text-slate-400" /> Appearance
          </h3>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            Switch between light and dark themes.
          </p>
          <button
            onClick={toggle}
            className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            Switch to {theme === 'dark' ? 'Light' : 'Dark'} mode
          </button>
        </Card>

        {/* Export */}
        <Card>
          <h3 className="mb-1 flex items-center gap-2 text-base font-semibold">
            <Download className="h-4 w-4 text-slate-400" /> Export Data
          </h3>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            Download a backup of all your categories and time entries.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <FileJson className="h-4 w-4" /> Export JSON
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </Card>

        {/* Import */}
        <Card>
          <h3 className="mb-1 flex items-center gap-2 text-base font-semibold">
            <Upload className="h-4 w-4 text-slate-400" /> Import Data
          </h3>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            Restore from a JSON backup. You can merge with existing data or overwrite everything.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFile}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" /> Choose JSON file…
          </button>
        </Card>

        {/* Danger zone */}
        <Card className="border-red-200 dark:border-red-500/30">
          <h3 className="mb-1 flex items-center gap-2 text-base font-semibold text-red-600 dark:text-red-400">
            <Trash2 className="h-4 w-4" /> Danger Zone
          </h3>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            Permanently delete all categories and entries. This cannot be undone.
          </p>
          <button
            onClick={() => setClearOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" /> Clear all data
          </button>
        </Card>
      </div>

      {/* Import mode confirm */}
      <ConfirmDialog
        open={!!importMode}
        title="Import data"
        message="How would you like to bring in this data?"
        confirmLabel="Overwrite all"
        cancelLabel="Merge"
        danger
        onConfirm={() => {
          if (importMode) {
            importData(importMode.text, 'overwrite');
            flash('Data overwritten successfully.');
          }
          setImportMode(null);
        }}
        onCancel={() => {
          if (importMode) {
            importData(importMode.text, 'merge');
            flash('Data merged successfully.');
          }
          setImportMode(null);
        }}
      >
        <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
          <p>
            <strong className="text-slate-700 dark:text-slate-200">Merge</strong> adds any new categories and entries without removing existing ones.
          </p>
          <p>
            <strong className="text-red-600 dark:text-red-400">Overwrite all</strong> replaces all current data with the imported file.
          </p>
        </div>
      </ConfirmDialog>

      {/* Clear confirm */}
      <ConfirmDialog
        open={clearOpen}
        title="Clear all data?"
        message="Every category and time entry will be permanently deleted. Consider exporting a backup first."
        confirmLabel="Delete everything"
        danger
        onConfirm={() => {
          clearAll();
          setClearOpen(false);
          flash('All data cleared.');
        }}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}
