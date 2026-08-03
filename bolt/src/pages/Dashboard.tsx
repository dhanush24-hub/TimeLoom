import { useEffect, useMemo, useState } from 'react';
import { Play, Pause, Square, Clock, Calendar, Trophy, History, Flame, Target, Timer as TimerIcon } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { Card, PageHeader } from '@/components/Shell';
import { WeeklyHeatmap } from '@/components/WeeklyHeatmap';
import { EmptyState } from '@/components/EmptyState';
import { CategoryDot } from '@/components/CategoryDot';
import { CategorySelect } from '@/components/CategorySelect';
import {
  minutesToday,
  minutesThisWeek,
  topCategoryThisWeek,
  formatHM,
  categoryStreak,
  minutesForCategoryToday,
  minutesForCategoryThisWeek,
} from '@/lib/stats';
import { formatClock, shortDate } from '@/lib/time';
import type { ViewKey } from '@/types';

export function Dashboard({ setView }: { setView: (v: ViewKey) => void }) {
  const {
    categories,
    entries,
    timer,
    pomodoro,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    setTimerCategory,
    startPomodoro,
    stopPomodoro,
    completePomodoroPhase,
  } = useData();
  const [tick, setTick] = useState(0);
  const [mode, setMode] = useState<'free' | 'pomodoro'>('free');

  useEffect(() => {
    if (!timer.running && !pomodoro.active) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [timer.running, pomodoro.active]);

  // Auto-complete pomodoro phase when countdown reaches zero
  useEffect(() => {
    if (!pomodoro.active || !pomodoro.endsAt) return;
    const msLeft = pomodoro.endsAt - Date.now();
    if (msLeft <= 0) {
      completePomodoroPhase();
      return;
    }
    const id = setTimeout(() => setTick((t) => t + 1), msLeft + 50);
    return () => clearTimeout(id);
  }, [pomodoro.active, pomodoro.endsAt, tick, completePomodoroPhase]);

  const elapsedMs =
    timer.accumulatedMs + (timer.running && timer.startedAt ? Date.now() - timer.startedAt : 0);

  const todayMin = minutesToday(entries);
  const weekMin = minutesThisWeek(entries);
  const top = topCategoryThisWeek(entries, categories);
  const recent = [...entries]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5);

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Unknown';
  const catColor = (id: string) => categories.find((c) => c.id === id)?.color ?? '#64748b';

  const categoriesWithGoals = useMemo(
    () => categories.filter((c) => c.goal && c.goal.minutes > 0),
    [categories],
  );

  const pomoMsLeft = pomodoro.active && pomodoro.endsAt
    ? Math.max(0, pomodoro.endsAt - Date.now())
    : 0;
  const pomoTotalMs = pomodoro.phase === 'focus'
    ? pomodoro.focusMinutes * 60000
    : pomodoro.breakMinutes * 60000;
  const pomoProgress = pomoTotalMs > 0 ? 1 - pomoMsLeft / pomoTotalMs : 0;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Track your time and see your week at a glance." />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Timer widget */}
        <Card className="lg:col-span-2">
          {/* Mode toggle */}
          <div className="mb-5 flex justify-center">
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                onClick={() => {
                  if (pomodoro.active) stopPomodoro();
                  setMode('free');
                }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  mode === 'free'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5" /> Free Timer
              </button>
              <button
                onClick={() => setMode('pomodoro')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  mode === 'pomodoro'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <TimerIcon className="h-3.5 w-3.5" /> Pomodoro
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-center sm:text-left">
              {mode === 'free' ? (
                <>
                  <p className="text-sm font-medium text-slate-400">Live Timer</p>
                  <div className="mt-1 font-mono text-5xl font-bold tabular-nums tracking-tight">
                    {formatClock(elapsedMs)}
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-2 sm:justify-start">
                    {timer.categoryId ? (
                      <>
                        <CategoryDot color={catColor(timer.categoryId)} size={12} />
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                          {catName(timer.categoryId)}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-slate-400">Pick a category to begin</span>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-slate-400">
                    {pomodoro.active
                      ? pomodoro.phase === 'focus'
                        ? 'Focus Session'
                        : 'Break Time'
                      : 'Pomodoro'}
                  </p>
                  <div className="mt-1 font-mono text-5xl font-bold tabular-nums tracking-tight">
                    {formatClock(pomoMsLeft)}
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-2 sm:justify-start">
                    {pomodoro.active ? (
                      <>
                        <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          Session {pomodoro.session + 1}
                        </span>
                        {timer.categoryId && (
                          <span className="flex items-center gap-1 text-sm text-slate-500">
                            <CategoryDot color={catColor(timer.categoryId)} size={10} />
                            {catName(timer.categoryId)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-sm text-slate-400">
                        {pomodoro.focusMinutes}m focus / {pomodoro.breakMinutes}m break
                      </span>
                    )}
                  </div>
                  {pomodoro.active && (
                    <div className="mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pomoProgress * 100}%`,
                          backgroundColor: pomodoro.phase === 'focus' ? '#10b981' : '#f59e0b',
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-col items-center gap-3">
              <CategorySelect
                value={timer.categoryId}
                onChange={setTimerCategory}
                categories={categories}
                disabled={timer.running || pomodoro.active}
                className="w-44"
              />

              <div className="flex gap-2">
                {mode === 'free' ? (
                  <>
                    {!timer.running && elapsedMs === 0 && (
                      <button
                        onClick={() => timer.categoryId && startTimer(timer.categoryId)}
                        disabled={!timer.categoryId}
                        className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Play className="h-4 w-4" /> Start
                      </button>
                    )}
                    {timer.running && (
                      <button
                        onClick={pauseTimer}
                        className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
                      >
                        <Pause className="h-4 w-4" /> Pause
                      </button>
                    )}
                    {!timer.running && elapsedMs > 0 && (
                      <button
                        onClick={resumeTimer}
                        className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <Play className="h-4 w-4" /> Resume
                      </button>
                    )}
                    {elapsedMs > 0 && (
                      <button
                        onClick={stopTimer}
                        className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
                      >
                        <Square className="h-4 w-4" /> Stop & Save
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {!pomodoro.active && (
                      <button
                        onClick={() => timer.categoryId && startPomodoro(timer.categoryId, pomodoro.focusMinutes, pomodoro.breakMinutes)}
                        disabled={!timer.categoryId}
                        className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Play className="h-4 w-4" /> Start Focus
                      </button>
                    )}
                    {pomodoro.active && (
                      <button
                        onClick={stopPomodoro}
                        className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
                      >
                        <Square className="h-4 w-4" /> Stop
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Stat cards */}
        <div className="grid gap-5 sm:grid-cols-3 lg:col-span-1 lg:grid-cols-1">
          <StatCard icon={Clock} label="Today" value={formatHM(todayMin)} tint="blue" />
          <StatCard icon={Calendar} label="This Week" value={formatHM(weekMin)} tint="emerald" />
          <StatCard
            icon={Trophy}
            label="Top Category"
            value={top.category ? top.category.name : '—'}
            sub={top.category ? formatHM(top.minutes) : undefined}
            color={top.category?.color}
            tint="amber"
          />
        </div>
      </div>

      {/* Goal progress */}
      {categoriesWithGoals.length > 0 && (
        <Card className="mt-5">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <Target className="h-4 w-4 text-slate-400" /> Goal Progress
          </h3>
          <div className="space-y-4">
            {categoriesWithGoals.map((c) => {
              const logged = c.goal!.period === 'daily'
                ? minutesForCategoryToday(entries, c.id)
                : minutesForCategoryThisWeek(entries, c.id);
              const pct = Math.min(100, (logged / c.goal!.minutes) * 100);
              return (
                <div key={c.id}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CategoryDot color={c.color} size={10} />
                      <span className="text-sm font-medium">{c.name}</span>
                      <span className="text-xs text-slate-400">
                        {c.goal!.period === 'daily' ? 'daily' : 'weekly'} goal: {c.goal!.minutes}m
                      </span>
                    </div>
                    <span className={`text-sm font-semibold tabular-nums ${pct >= 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                      {formatHM(logged)} / {formatHM(c.goal!.minutes)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: c.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Heatmap */}
      <Card className="mt-5">
        <h3 className="mb-4 text-base font-semibold">Weekly Heatmap</h3>
        {entries.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Log time to see your heatmap fill in.
          </p>
        ) : (
          <WeeklyHeatmap entries={entries} categories={categories} />
        )}
      </Card>

      {/* Recent entries */}
      <Card className="mt-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <History className="h-4 w-4 text-slate-400" /> Recent Entries
          </h3>
          <button
            onClick={() => setView('timeline')}
            className="text-sm font-medium text-blue-600 transition hover:text-blue-700 dark:text-blue-400"
          >
            View all
          </button>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={History}
            title="No entries yet"
            message="Start the timer above or add a manual entry to begin tracking your time."
            action={{ label: 'Add an entry', onClick: () => setView('log') }}
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {recent.map((e) => {
              const streak = categoryStreak(entries, e.categoryId);
              return (
                <li key={e.id} className="flex items-center gap-3 py-3">
                  <CategoryDot color={catColor(e.categoryId)} size={12} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {catName(e.categoryId)}
                      </p>
                      {streak > 0 && (
                        <StreakBadge count={streak} />
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      {shortDate(e.date)} · {e.startTime}–{e.endTime}
                      {e.notes && <span> — {e.notes}</span>}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                    {formatHM(e.durationMinutes)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function StreakBadge({ count }: { count: number }) {
  return (
    <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-orange-50 px-1.5 py-0.5 text-xs font-semibold text-orange-600 dark:bg-orange-500/10 dark:text-orange-400">
      <Flame className="h-3 w-3" />
      {count}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
  tint,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  sub?: string;
  color?: string;
  tint: 'blue' | 'emerald' | 'amber';
}) {
  const tints: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tints[tint]}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400">{label}</p>
          <div className="flex items-center gap-1.5">
            {color && <CategoryDot color={color} />}
            <p className="truncate text-lg font-bold leading-tight">{value}</p>
          </div>
          {sub && <p className="text-xs text-slate-400">{sub}</p>}
        </div>
      </div>
    </div>
  );
}
