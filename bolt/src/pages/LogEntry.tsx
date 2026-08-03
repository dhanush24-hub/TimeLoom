import { useState } from 'react';
import { PlusCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { Card, PageHeader } from '@/components/Shell';
import { CategoryDot } from '@/components/CategoryDot';
import { DatePicker } from '@/components/DatePicker';
import { TimePicker } from '@/components/TimePicker';
import { todayISO, minutesBetween, formatHM, fromISODate } from '@/lib/time';

export function LogEntry() {
  const { categories, entries, addEntry } = useData();
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const duration = minutesBetween(startTime, endTime);

  const overlaps = entries.filter((e) => {
    if (e.date !== date) return false;
    return startTime < e.endTime && endTime > e.startTime;
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);

    if (!categoryId) {
      setError('Please choose a category.');
      return;
    }
    if (duration <= 0) {
      setError('End time must be after start time.');
      return;
    }

    addEntry({ categoryId, date, startTime, endTime, notes: notes.trim() });
    setSaved(true);
    setNotes('');
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div>
      <PageHeader title="Log Time" subtitle="Add a past time block manually." />
      <div className="mx-auto max-w-xl">
        <Card>
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">
                Category
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      categoryId === c.id
                        ? 'border-transparent text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                    style={categoryId === c.id ? { backgroundColor: c.color } : undefined}
                  >
                    <CategoryDot color={categoryId === c.id ? '#ffffff' : c.color} />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">Date</label>
                <DatePicker
                  value={date}
                  onChange={setDate}
                  max={todayISO()}
                  clearable={false}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">Start</label>
                <TimePicker value={startTime} onChange={setStartTime} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">End</label>
                <TimePicker value={endTime} onChange={setEndTime} />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="What did you work on?"
                className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-2.5 dark:bg-slate-800/50">
              <span className="text-sm text-slate-500 dark:text-slate-400">Duration</span>
              <span className="font-mono text-lg font-bold tabular-nums">{formatHM(duration)}</span>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" /> {error}
              </div>
            )}
            {overlaps.length > 0 && !error && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                This overlaps {overlaps.length} existing entr{overlaps.length === 1 ? 'y' : 'ies'} on {fromISODate(date).toLocaleDateString()}. It will be saved anyway.
              </div>
            )}
            {saved && (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> Entry saved!
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <PlusCircle className="h-4 w-4" /> Add Entry
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
