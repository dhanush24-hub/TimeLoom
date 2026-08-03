import type { TimeEntry, Category } from '@/types';
import { fromISODate, startOfWeek, addDays, toISODate, formatHM } from '@/lib/time';

interface HeatmapProps {
  entries: TimeEntry[];
  weeks?: number;
  categories: Category[];
}

export function WeeklyHeatmap({ entries, weeks = 12, categories }: HeatmapProps) {
  const today = new Date();
  const sow = startOfWeek(today);
  const gridStart = addDays(sow, -(weeks - 1) * 7);

  const dayMinutes = new Map<string, Map<string, number>>(); // date -> categoryId -> minutes

  for (const e of entries) {
    const d = fromISODate(e.date);
    if (d < gridStart || d > today) continue;
    const byCat = dayMinutes.get(e.date) ?? new Map<string, number>();
    byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? 0) + e.durationMinutes);
    dayMinutes.set(e.date, byCat);
  }

  const totalForDate = (date: string) => {
    const byCat = dayMinutes.get(date);
    if (!byCat) return 0;
    let t = 0;
    for (const v of byCat.values()) t += v;
    return t;
  };

  const maxMin = Math.max(60, ...Array.from(dayMinutes.keys()).map(totalForDate));

  const colorForCell = (date: string) => {
    const total = totalForDate(date);
    if (total === 0) return 'rgba(148,163,184,0.15)';
    const byCat = dayMinutes.get(date)!;
    const dominant = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1])[0];
    const cat = categories.find((c) => c.id === dominant[0]);
    const base = cat?.color ?? '#64748b';
    const intensity = Math.min(1, total / maxMin);
    return hexWithOpacity(base, 0.25 + intensity * 0.75);
  };

  const columns: Date[][] = [];
  for (let w = 0; w < weeks; w++) {
    const colStart = addDays(gridStart, w * 7);
    const col: Date[] = [];
    for (let dy = 0; dy < 7; dy++) col.push(addDays(colStart, dy));
    columns.push(col);
  }

  const monthLabels: { label: string; col: number }[] = [];
  let lastMonth = -1;
  columns.forEach((col, i) => {
    const m = col[0].getMonth();
    if (m !== lastMonth) {
      monthLabels.push({
        label: col[0].toLocaleDateString(undefined, { month: 'short' }),
        col: i,
      });
      lastMonth = m;
    }
  });

  return (
    <div className="overflow-x-auto pb-2">
      <div className="inline-block min-w-full">
        <div className="mb-1 flex pl-8 text-[10px] text-slate-400">
          {monthLabels.map((m) => (
            <div
              key={m.col}
              style={{ width: 16, marginRight: 3 }}
              className="text-center"
            >
              {m.label}
            </div>
          ))}
        </div>
        <div className="flex gap-[3px]">
          <div className="flex flex-col justify-around pr-1 text-[10px] text-slate-400">
            {['Mon', 'Wed', 'Fri'].map((d) => (
              <div key={d} style={{ height: 14 }} className="leading-none">
                {d}
              </div>
            ))}
          </div>
          {columns.map((col, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              {col.map((d) => {
                const iso = toISODate(d);
                const future = d > today;
                const total = totalForDate(iso);
                return (
                  <div
                    key={iso}
                    title={`${iso} • ${formatHM(total)}`}
                    className="rounded-[3px] transition-transform hover:scale-125"
                    style={{
                      width: 14,
                      height: 14,
                      backgroundColor: future
                        ? 'transparent'
                        : colorForCell(iso),
                      border: future
                        ? '1px solid rgba(148,163,184,0.15)'
                        : 'none',
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
          Less
          <div className="rounded-[3px]" style={{ width: 11, height: 11, backgroundColor: 'rgba(148,163,184,0.15)' }} />
          <div className="rounded-[3px]" style={{ width: 11, height: 11, backgroundColor: hexWithOpacity('#3b82f6', 0.4) }} />
          <div className="rounded-[3px]" style={{ width: 11, height: 11, backgroundColor: hexWithOpacity('#3b82f6', 0.7) }} />
          <div className="rounded-[3px]" style={{ width: 11, height: 11, backgroundColor: hexWithOpacity('#3b82f6', 1) }} />
          More
        </div>
      </div>
    </div>
  );
}

function hexWithOpacity(hex: string, opacity: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
