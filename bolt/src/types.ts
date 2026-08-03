export interface CategoryGoal {
  minutes: number;
  period: 'daily' | 'weekly';
}

export interface Category {
  id: string;
  name: string;
  color: string; // hex
  goal?: CategoryGoal | null;
}

export interface TimeEntry {
  id: string;
  categoryId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  notes: string;
}

export interface TimerState {
  categoryId: string | null;
  startedAt: number | null; // epoch ms when running started (null = not running)
  accumulatedMs: number; // paused accumulated time
  running: boolean;
}

export type PomodoroPhase = 'focus' | 'break';

export interface PomodoroState {
  active: boolean;
  phase: PomodoroPhase;
  session: number; // number of completed focus sessions
  focusMinutes: number;
  breakMinutes: number;
  endsAt: number | null; // epoch ms when current phase ends
}

export interface AppData {
  version: number;
  categories: Category[];
  entries: TimeEntry[];
  timer: TimerState;
  pomodoro: PomodoroState;
}

export const STORAGE_KEY = 'timeloom:data:v1';
export const THEME_KEY = 'timeloom:theme';

export type ViewKey =
  | 'dashboard'
  | 'log'
  | 'timeline'
  | 'categories'
  | 'reports'
  | 'settings';
