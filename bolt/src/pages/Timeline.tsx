import { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, ListTree, X, Save } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { Card, PageHeader } from '@/components/Shell';
import { EmptyState } from '@/components/EmptyState';
import { CategoryDot } from '@/components/CategoryDot';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DatePicker } from '@/components/DatePicker';
import { TimePicker } from '@/components/TimePicker';
import { CategorySelect } from '@/components/CategorySelect';
import { longDate, formatHM, todayISO, minutesBetween } from '@/lib/time';
import type { TimeEntry } from '@/types';

export function Timeline() {
  const { categories, entries, updateEntry, deleteEntry } = useData();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [editing, setEditing] = useState<TimeEntry | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return entries
      .filter((e) => {
        if (catFilter !== 'all' && e.categoryId !== catFilter) return false;
        if (query && !e.notes.toLowerCase().includes(query.toLowerCase())) return false;
        if (fromDate && e.date < fromDate) return false;
        if (toDate && e.date > toDate) return false;
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date === b.date ? (a.startTime < b.startTime ? 1 : -1) : -1));
  }, [entries, query, catFilter, fromDate, toDate]);

  const grouped = useMemo(() => {
    const map = new Map<string, TimeEntry[]>();
    for (const e of filtered) {
      const arr = map.get(e.date) ?? [];
      arr.push(e);
      map.set(e.date, arr);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Unknown';
  const catColor = (id: string) => categories.find((c) => c.id === id)?.color ?? '#64748b';

  const clearFilters = () => {
    setQuery('');
    setCatFilter('all');
    setFromDate('');
    setToDate('');
  };

  const hasFilters = query || catFilter !== 'all' || fromDate || toDate;

  return (
    <div>
      <PageHeader title="Timeline" subtitle="All your time entries, chronologically." />

      <Card className="mb-5">
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <CategorySelect
              value={catFilter === 'all' ? null : catFilter}
              onChange={(id) => setCatFilter(id ?? 'all')}
              categories={categories}
              allowNone
              noneLabel="All categories"
              className="w-40"
            />
            <DatePicker
              value={fromDate}
              onChange={setFromDate}
              max={toDate || todayISO()}
              placeholder="From date"
              className="w-40"
            />
            <span className="self-center text-slate-400">to</span>
            <DatePicker
              value={toDate}
              onChange={setToDate}
              min={fromDate}
              max={todayISO()}
              placeholder="To date"
              className="w-40"
            />
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" /> Clear
              </button>
            )}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListTree}
          title={hasFilters ? 'No matching entries' : 'No entries yet'}
          message={hasFilters ? 'Try adjusting your filters or search.' : 'Head to the Log page to add your first time entry.'}
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([date, items]) => {
            const dayTotal = items.reduce((s, e) => s + e.durationMinutes, 0);
            return (
              <div key={date}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {longDate(date)}
                  </h3>
                  <span className="text-xs font-medium text-slate-400">
                    {formatHM(dayTotal)}
                  </span>
                </div>
                <Card className="!p-0 overflow-hidden">
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {items.map((e) => (
                      <li key={e.id} className="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <span
                          className="h-10 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: catColor(e.categoryId) }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">
                            {catName(e.categoryId)}
                            {e.notes && (
                              <span className="text-slate-400"> — {e.notes}</span>
                            )}
                          </p>
                          <p className="text-xs text-slate-400">
                            {e.startTime}–{e.endTime} · {formatHM(e.durationMinutes)}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100">
                          <button
                            onClick={() => setEditing(e)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-200 hover:text-blue-600 dark:hover:bg-slate-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteId(e.id)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <EditModal
          entry={editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            updateEntry(editing.id, patch);
            setEditing(null);
          }}
        />
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete this entry?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        danger
        onConfirm={() => {
          if (deleteId) deleteEntry(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

function EditModal({
  entry,
  categories,
  onClose,
  onSave,
}: {
  entry: TimeEntry;
  categories: { id: string; name: string; color: string }[];
  onClose: () => void;
  onSave: (patch: Partial<TimeEntry>) => void;
}) {
  const [categoryId, setCategoryId] = useState(entry.categoryId);
  const [date, setDate] = useState(entry.date);
  const [startTime, setStartTime] = useState(entry.startTime);
  const [endTime, setEndTime] = useState(entry.endTime);
  const [notes, setNotes] = useState(entry.notes);

  const duration = minutesBetween(startTime, endTime);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-800">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Edit Entry</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-500">Category</label>
            <CategorySelect
              value={categoryId}
              onChange={(id) => setCategoryId(id ?? '')}
              categories={categories}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-500">Date</label>
              <DatePicker value={date} onChange={setDate} clearable={false} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-500">Start</label>
              <TimePicker value={startTime} onChange={setStartTime} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-500">End</label>
              <TimePicker value={endTime} onChange={setEndTime} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-500">Notes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-2 dark:bg-slate-800/50">
            <span className="text-sm text-slate-500">Duration</span>
            <span className="font-mono font-bold tabular-nums">{formatHM(duration)}</span>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">Cancel</button>
          <button
            onClick={() => onSave({ categoryId, date, startTime, endTime, notes: notes.trim() })}
            disabled={duration <= 0}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
          >
            <Save className="h-4 w-4" /> Save
          </button>
        </div>
      </div>
    </div>
  );
}
