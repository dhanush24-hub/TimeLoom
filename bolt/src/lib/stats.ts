import type { TimeEntry, Category } from '@/types';
import {
  fromISODate,
  isToday,
  isThisWeek,
  startOfWeek,
  addDays,
  toISODate,
  formatHM,
} from '@/lib/time';

export function totalMinutes(entries: TimeEntry[]): number {
  return entries.reduce((s, e) => s + e.durationMinutes, 0);
}

export function minutesToday(entries: TimeEntry[]): number {
  return totalMinutes(entries.filter((e) => isToday(e.date)));
}

export function minutesThisWeek(entries: TimeEntry[]): number {
  return totalMinutes(entries.filter((e) => isThisWeek(e.date)));
}

export function topCategoryThisWeek(
  entries: TimeEntry[],
  categories: Category[],
): { category: Category | null; minutes: number } {
  const week = entries.filter((e) => isThisWeek(e.date));
  const byCat = new Map<string, number>();
  for (const e of week) {
    byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? 0) + e.durationMinutes);
  }
  let topId: string | null = null;
  let topMin = 0;
  for (const [id, m] of byCat) {
    if (m > topMin) {
      topId = id;
      topMin = m;
    }
  }
  const category = topId ? categories.find((c) => c.id === topId) ?? null : null;
  return { category, minutes: topMin };
}

export function minutesByCategory(
  entries: TimeEntry[],
): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of entries) {
    m.set(e.categoryId, (m.get(e.categoryId) ?? 0) + e.durationMinutes);
  }
  return m;
}

export function dailyTotalsLastDays(entries: TimeEntry[], days: number) {
  const today = new Date();
  const start = addDays(today, -(days - 1));
  const map = new Map<string, number>();
  for (const e of entries) {
    const d = fromISODate(e.date);
    if (d >= start && d <= today) {
      map.set(e.date, (map.get(e.date) ?? 0) + e.durationMinutes);
    }
  }
  const out: { date: string; label: string; minutes: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i);
    const iso = toISODate(d);
    out.push({
      date: iso,
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      minutes: map.get(iso) ?? 0,
    });
  }
  return out;
}

export function mostProductiveDay(entries: TimeEntry[]): { date: string | null; minutes: number } {
  const map = new Map<string, number>();
  for (const e of entries) {
    map.set(e.date, (map.get(e.date) ?? 0) + e.durationMinutes);
  }
  let best: string | null = null;
  let bestMin = 0;
  for (const [d, m] of map) {
    if (m > bestMin) {
      best = d;
      bestMin = m;
    }
  }
  return { date: best, minutes: bestMin };
}

export function longestStreak(entries: TimeEntry[]): number {
  if (entries.length === 0) return 0;
  const days = new Set(entries.map((e) => e.date));
  let best = 0;
  let cur = 0;
  const sorted = Array.from(days).sort();
  let prev: Date | null = null;
  for (const iso of sorted) {
    const d = fromISODate(iso);
    if (prev && d.getTime() - prev.getTime() === 86400000) {
      cur++;
    } else {
      cur = 1;
    }
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

export function entriesForWeekOf(entries: TimeEntry[], ref: Date): TimeEntry[] {
  const start = startOfWeek(ref);
  const end = addDays(start, 7);
  return entries.filter((e) => {
    const d = fromISODate(e.date);
    return d >= start && d < end;
  });
}

export { formatHM };

export function categoryStreak(entries: TimeEntry[], categoryId: string): number {
  const dates = new Set(
    entries.filter((e) => e.categoryId === categoryId).map((e) => e.date),
  );
  if (dates.size === 0) return 0;
  let streak = 0;
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  while (dates.has(toISODate(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function minutesForCategoryToday(
  entries: TimeEntry[],
  categoryId: string,
): number {
  return totalMinutes(
    entries.filter((e) => e.categoryId === categoryId && isToday(e.date)),
  );
}

export function minutesForCategoryThisWeek(
  entries: TimeEntry[],
  categoryId: string,
): number {
  return totalMinutes(
    entries.filter((e) => e.categoryId === categoryId && isThisWeek(e.date)),
  );
}
