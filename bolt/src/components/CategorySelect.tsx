import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { CategoryDot } from '@/components/CategoryDot';

export interface CategoryOption {
  id: string;
  name: string;
  color: string;
}

interface Props {
  value: string | null;
  onChange: (id: string | null) => void;
  categories: CategoryOption[];
  placeholder?: string;
  allowNone?: boolean;
  noneLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function CategorySelect({
  value,
  onChange,
  categories,
  placeholder = 'Select category…',
  allowNone = false,
  noneLabel = 'All categories',
  disabled = false,
  className = '',
}: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const selected = value ? categories.find((c) => c.id === value) : null;

  const handleSelect = (id: string | null) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        {selected ? (
          <>
            <CategoryDot color={selected.color} size={10} />
            <span className="flex-1 text-left truncate">{selected.name}</span>
          </>
        ) : allowNone && value === null ? (
          <span className="flex-1 text-left text-slate-500">{noneLabel}</span>
        ) : (
          <span className="flex-1 text-left text-slate-400">{placeholder}</span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-full overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-800">
          {allowNone && (
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition ${
                value === null
                  ? 'bg-blue-50 font-semibold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" />
              <span className="flex-1 text-left">{noneLabel}</span>
              {value === null && <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
            </button>
          )}
          {categories.map((c) => {
            const isSelected = c.id === value;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelect(c.id)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition ${
                  isSelected
                    ? 'bg-blue-50 font-semibold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <CategoryDot color={c.color} size={10} />
                <span className="flex-1 text-left truncate">{c.name}</span>
                {isSelected && <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
