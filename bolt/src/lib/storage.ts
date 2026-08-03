import type { AppData, TimeEntry, Category, PomodoroState } from '@/types';
import { STORAGE_KEY } from '@/types';
import { defaultCategories } from '@/lib/seed';

const defaultPomodoro = (): PomodoroState => ({
  active: false,
  phase: 'focus',
  session: 0,
  focusMinutes: 25,
  breakMinutes: 5,
  endsAt: null,
});

export function emptyData(): AppData {
  return {
    version: 1,
    categories: defaultCategories(),
    entries: [],
    timer: { categoryId: null, startedAt: null, accumulatedMs: 0, running: false },
    pomodoro: defaultPomodoro(),
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      version: 1,
      categories: (parsed.categories ?? defaultCategories()).map((c) => ({
        ...c,
        goal: c.goal ?? null,
      })),
      entries: parsed.entries ?? [],
      timer: parsed.timer ?? {
        categoryId: null,
        startedAt: null,
        accumulatedMs: 0,
        running: false,
      },
      pomodoro: parsed.pomodoro ?? defaultPomodoro(),
    };
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function exportJSON(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function importJSON(text: string): AppData {
  const parsed = JSON.parse(text) as Partial<AppData>;
  const cats = (parsed.categories ?? []).map((c) => ({
    id: String(c.id),
    name: String(c.name),
    color: String(c.color),
    goal: c.goal ?? null,
  })) as Category[];
  const entries = (parsed.entries ?? []).map((e) => ({
    id: String(e.id),
    categoryId: String(e.categoryId),
    date: String(e.date),
    startTime: String(e.startTime),
    endTime: String(e.endTime),
    durationMinutes: Number(e.durationMinutes),
    notes: String(e.notes ?? ''),
  })) as TimeEntry[];
  return {
    version: 1,
    categories: cats,
    entries,
    timer: {
      categoryId: null,
      startedAt: null,
      accumulatedMs: 0,
      running: false,
    },
    pomodoro: parsed.pomodoro ?? {
      active: false,
      phase: 'focus',
      session: 0,
      focusMinutes: 25,
      breakMinutes: 5,
      endsAt: null,
    },
  };
}

export function mergeData(current: AppData, incoming: AppData): AppData {
  const byId = new Map<string, Category>();
  current.categories.forEach((c) => byId.set(c.id, c));
  incoming.categories.forEach((c) => {
    if (!byId.has(c.id)) byId.set(c.id, c);
  });
  const entById = new Map<string, TimeEntry>();
  current.entries.forEach((e) => entById.set(e.id, e));
  incoming.entries.forEach((e) => {
    if (!entById.has(e.id)) entById.set(e.id, e);
  });
  return {
    version: 1,
    categories: Array.from(byId.values()),
    entries: Array.from(entById.values()),
    timer: current.timer,
    pomodoro: current.pomodoro,
  };
}

function csvField(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function entriesToCSV(entries: TimeEntry[], categories: Category[]): string {
  const catName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? '';
  const header = [
    'id',
    'date',
    'category',
    'startTime',
    'endTime',
    'durationMinutes',
    'notes',
  ];
  const rows = entries.map((e) => [
    csvField(e.id),
    csvField(e.date),
    csvField(catName(e.categoryId)),
    csvField(e.startTime),
    csvField(e.endTime),
    csvField(String(e.durationMinutes)),
    csvField(e.notes ?? ''),
  ]);
  return [header, ...rows].map((r) => r.join(',')).join('\n');
}

export function download(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
