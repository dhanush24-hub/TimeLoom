import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type {
  AppData,
  Category,
  TimeEntry,
  TimerState,
  PomodoroState,
  PomodoroPhase,
} from '@/types';
import { loadData, saveData, emptyData, importJSON, mergeData } from '@/lib/storage';
import { minutesBetween, uid, toISODate } from '@/lib/time';

interface DataCtx {
  data: AppData;
  categories: Category[];
  entries: TimeEntry[];
  timer: TimerState;
  pomodoro: PomodoroState;
  addEntry: (e: Omit<TimeEntry, 'id' | 'durationMinutes'>) => void;
  updateEntry: (id: string, patch: Partial<TimeEntry>) => void;
  deleteEntry: (id: string) => void;
  addCategory: (c: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string, mode: 'reassign' | 'delete', toId?: string) => void;
  startTimer: (categoryId: string) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => void;
  resetTimer: () => void;
  setTimerCategory: (id: string | null) => void;
  startPomodoro: (categoryId: string, focusMinutes: number, breakMinutes: number) => void;
  stopPomodoro: () => void;
  setPomodoroDurations: (focusMinutes: number, breakMinutes: number) => void;
  completePomodoroPhase: () => void;
  importData: (text: string, mode: 'merge' | 'overwrite') => void;
  clearAll: () => void;
}

const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData());
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    saveData(data);
  }, [data]);

  const addEntry: DataCtx['addEntry'] = (e) => {
    const duration = minutesBetween(e.startTime, e.endTime);
    const entry: TimeEntry = { ...e, id: uid(), durationMinutes: duration };
    setData((d) => ({ ...d, entries: [...d.entries, entry] }));
  };

  const updateEntry: DataCtx['updateEntry'] = (id, patch) => {
    setData((d) => ({
      ...d,
      entries: d.entries.map((e) => {
        if (e.id !== id) return e;
        const merged = { ...e, ...patch };
        if (patch.startTime || patch.endTime) {
          merged.durationMinutes = minutesBetween(merged.startTime, merged.endTime);
        }
        return merged;
      }),
    }));
  };

  const deleteEntry: DataCtx['deleteEntry'] = (id) => {
    setData((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) }));
  };

  const addCategory: DataCtx['addCategory'] = (c) => {
    setData((d) => ({
      ...d,
      categories: [...d.categories, { ...c, id: uid() }],
    }));
  };

  const updateCategory: DataCtx['updateCategory'] = (id, patch) => {
    setData((d) => ({
      ...d,
      categories: d.categories.map((c) =>
        c.id === id ? { ...c, ...patch } : c,
      ),
    }));
  };

  const deleteCategory: DataCtx['deleteCategory'] = (id, mode, toId) => {
    setData((d) => {
      let entries = d.entries;
      if (mode === 'reassign' && toId) {
        entries = d.entries.map((e) =>
          e.categoryId === id ? { ...e, categoryId: toId } : e,
        );
      } else if (mode === 'delete') {
        entries = d.entries.filter((e) => e.categoryId !== id);
      }
      return {
        ...d,
        categories: d.categories.filter((c) => c.id !== id),
        entries,
      };
    });
  };

  const startTimer: DataCtx['startTimer'] = (categoryId) => {
    setData((d) => ({
      ...d,
      timer: {
        categoryId,
        startedAt: Date.now(),
        accumulatedMs: 0,
        running: true,
      },
    }));
  };

  const pauseTimer: DataCtx['pauseTimer'] = () => {
    setData((d) => {
      if (!d.timer.running || !d.timer.startedAt) return d;
      const acc = d.timer.accumulatedMs + (Date.now() - d.timer.startedAt);
      return {
        ...d,
        timer: { ...d.timer, running: false, startedAt: null, accumulatedMs: acc },
      };
    });
  };

  const resumeTimer: DataCtx['resumeTimer'] = () => {
    setData((d) => ({
      ...d,
      timer: { ...d.timer, running: true, startedAt: Date.now() },
    }));
  };

  const stopTimer: DataCtx['stopTimer'] = () => {
    setData((d) => {
      const t = d.timer;
      if (!t.categoryId) return d;
      let totalMs = t.accumulatedMs;
      if (t.running && t.startedAt) totalMs += Date.now() - t.startedAt;
      const minutes = Math.max(1, Math.round(totalMs / 60000));
      const now = new Date();
      const start = new Date(now.getTime() - totalMs);
      const date = toISODate(start);
      const startTime = `${String(start.getHours()).padStart(2, '0')}:${String(
        start.getMinutes(),
      ).padStart(2, '0')}`;
      const endTime = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes(),
      ).padStart(2, '0')}`;
      const entry: TimeEntry = {
        id: uid(),
        categoryId: t.categoryId,
        date,
        startTime,
        endTime,
        durationMinutes: minutes,
        notes: '',
      };
      return {
        ...d,
        entries: [...d.entries, entry],
        timer: {
          categoryId: null,
          startedAt: null,
          accumulatedMs: 0,
          running: false,
        },
      };
    });
  };

  const resetTimer: DataCtx['resetTimer'] = () => {
    setData((d) => ({
      ...d,
      timer: { categoryId: null, startedAt: null, accumulatedMs: 0, running: false },
    }));
  };

  const setTimerCategory: DataCtx['setTimerCategory'] = (id) => {
    setData((d) => ({ ...d, timer: { ...d.timer, categoryId: id } }));
  };

  const startPomodoro: DataCtx['startPomodoro'] = (categoryId, focusMinutes, breakMinutes) => {
    setData((d) => ({
      ...d,
      pomodoro: {
        active: true,
        phase: 'focus',
        session: 0,
        focusMinutes,
        breakMinutes,
        endsAt: Date.now() + focusMinutes * 60000,
      },
      timer: { ...d.timer, categoryId },
    }));
  };

  const stopPomodoro: DataCtx['stopPomodoro'] = () => {
    setData((d) => ({
      ...d,
      pomodoro: { ...d.pomodoro, active: false, endsAt: null },
    }));
  };

  const setPomodoroDurations: DataCtx['setPomodoroDurations'] = (focusMinutes, breakMinutes) => {
    setData((d) => ({
      ...d,
      pomodoro: { ...d.pomodoro, focusMinutes, breakMinutes },
    }));
  };

  const completePomodoroPhase: DataCtx['completePomodoroPhase'] = () => {
    setData((d) => {
      const p = d.pomodoro;
      if (!p.active) return d;
      if (p.phase === 'focus') {
        const minutes = p.focusMinutes;
        const now = new Date();
        const start = new Date(now.getTime() - minutes * 60000);
        const date = toISODate(start);
        const startTime = `${String(start.getHours()).padStart(2, '0')}:${String(
          start.getMinutes(),
        ).padStart(2, '0')}`;
        const endTime = `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes(),
        ).padStart(2, '0')}`;
        const entry: TimeEntry = {
          id: uid(),
          categoryId: d.timer.categoryId ?? '',
          date,
          startTime,
          endTime,
          durationMinutes: minutes,
          notes: `Pomodoro #${p.session + 1}`,
        };
        const nextPhase: PomodoroPhase = 'break';
        return {
          ...d,
          entries: d.timer.categoryId ? [...d.entries, entry] : d.entries,
          pomodoro: {
            ...p,
            phase: nextPhase,
            session: p.session + 1,
            endsAt: Date.now() + p.breakMinutes * 60000,
          },
        };
      }
      return {
        ...d,
        pomodoro: {
          ...p,
          phase: 'focus',
          endsAt: Date.now() + p.focusMinutes * 60000,
        },
      };
    });
  };

  const importData: DataCtx['importData'] = (text, mode) => {
    setData((d) => {
      const incoming = importJSON(text);
      return mode === 'overwrite' ? incoming : mergeData(d, incoming);
    });
  };

  const clearAll: DataCtx['clearAll'] = () => {
    setData(emptyData());
  };

  const value: DataCtx = {
    data,
    categories: data.categories,
    entries: data.entries,
    timer: data.timer,
    pomodoro: data.pomodoro,
    addEntry,
    updateEntry,
    deleteEntry,
    addCategory,
    updateCategory,
    deleteCategory,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    resetTimer,
    setTimerCategory,
    startPomodoro,
    stopPomodoro,
    setPomodoroDurations,
    completePomodoroPhase,
    importData,
    clearAll,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData(): DataCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useData must be used within DataProvider');
  return c;
}
