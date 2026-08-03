import { useEffect, useRef, useState } from 'react';
import { Clock as ClockIcon, ChevronDown } from 'lucide-react';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function to12h(h24: number): { h: number; ampm: 'AM' | 'PM' } {
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  let h = h24 % 12;
  if (h === 0) h = 12;
  return { h, ampm };
}

function from12h(h: number, ampm: 'AM' | 'PM'): number {
  let h24 = h % 12;
  if (ampm === 'PM') h24 += 12;
  return h24;
}

function toDisplay(hm: string): string {
  if (!hm) return '';
  const [h24, m] = hm.split(':').map(Number);
  const { h, ampm } = to12h(h24);
  return `${pad2(h)}:${pad2(m)} ${ampm}`;
}

interface Props {
  value: string;
  onChange: (hm: string) => void;
  placeholder?: string;
  className?: string;
}

export function TimePicker({ value, onChange, placeholder = '--:--', className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const [h24, m] = value ? value.split(':').map(Number) : [0, 0];
  const { h: h12, ampm } = to12h(h24);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const setHour = (newH12: number) => {
    const h24New = from12h(newH12, ampm);
    onChange(`${pad2(h24New)}:${pad2(m)}`);
  };
  const setMinute = (newM: number) => {
    onChange(`${pad2(h24)}:${pad2(newM)}`);
  };
  const setAmpm = (ap: 'AM' | 'PM') => {
    const h24New = from12h(h12, ap);
    onChange(`${pad2(h24New)}:${pad2(m)}`);
  };

  const hours = Array.from({ length: 12 }, (_, i) => i + 1);
  const minutes = Array.from({ length: 12 }, (_, i) => i * 5);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
      >
        <ClockIcon className="h-4 w-4 shrink-0 text-slate-400" />
        <span className={value ? 'flex-1 text-left' : 'flex-1 text-left text-slate-400'}>
          {value ? toDisplay(value) : placeholder}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-800">
          <div className="grid grid-cols-3 gap-2">
            {/* Hours */}
            <div>
              <p className="mb-1.5 text-center text-xs font-semibold text-slate-400">Hour</p>
              <div className="max-h-40 overflow-y-auto rounded-lg bg-slate-50 dark:bg-slate-900/50">
                {hours.map((hVal) => (
                  <button
                    key={hVal}
                    type="button"
                    onClick={() => setHour(hVal)}
                    className={`flex w-full items-center justify-center py-1.5 text-sm transition ${
                      h12 === hVal
                        ? 'bg-blue-600 font-semibold text-white'
                        : 'text-slate-600 hover:bg-blue-50 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {pad2(hVal)}
                  </button>
                ))}
              </div>
            </div>

            {/* Minutes */}
            <div>
              <p className="mb-1.5 text-center text-xs font-semibold text-slate-400">Min</p>
              <div className="max-h-40 overflow-y-auto rounded-lg bg-slate-50 dark:bg-slate-900/50">
                {minutes.map((mVal) => (
                  <button
                    key={mVal}
                    type="button"
                    onClick={() => setMinute(mVal)}
                    className={`flex w-full items-center justify-center py-1.5 text-sm transition ${
                      m === mVal
                        ? 'bg-blue-600 font-semibold text-white'
                        : 'text-slate-600 hover:bg-blue-50 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {pad2(mVal)}
                  </button>
                ))}
              </div>
            </div>

            {/* AM/PM */}
            <div>
              <p className="mb-1.5 text-center text-xs font-semibold text-slate-400">Period</p>
              <div className="flex flex-col gap-1.5">
                {(['AM', 'PM'] as const).map((ap) => (
                  <button
                    key={ap}
                    type="button"
                    onClick={() => setAmpm(ap)}
                    className={`flex items-center justify-center rounded-lg py-2 text-sm font-semibold transition ${
                      ampm === ap
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-50 text-slate-600 hover:bg-blue-50 dark:bg-slate-900/50 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {ap}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 border-t border-slate-100 pt-2 text-center dark:border-slate-700">
            <span className="font-mono text-sm font-bold tabular-nums">{toDisplay(value)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
