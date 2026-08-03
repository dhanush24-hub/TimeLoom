import { useState } from 'react';
import { Tags, Plus, Pencil, Trash2, X, Check, Target } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { Card, PageHeader } from '@/components/Shell';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CategorySelect } from '@/components/CategorySelect';
import { CategoryDot } from '@/components/CategoryDot';

const PALETTE = [
  '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#ef4444',
  '#8b5cf6', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
  '#14b8a6', '#eab308', '#0ea5e9', '#22c55e', '#a855f7',
];

export function Categories() {
  const { categories, entries, addCategory, updateCategory, deleteCategory } = useData();
  const [editing, setEditing] = useState<{ id: string; name: string; color: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [reassignTo, setReassignTo] = useState('');

  const countFor = (id: string) => entries.filter((e) => e.categoryId === id).length;

  const otherCats = (id: string) => categories.filter((c) => c.id !== id);

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="Organize your time into categories."
        action={
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> New
          </button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="No categories"
          message="Create your first category to start organizing your time."
          action={{ label: 'Add category', onClick: () => setCreating(true) }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Card key={c.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                  style={{ backgroundColor: c.color }}
                >
                  <CategoryDot color="#ffffff" size={16} />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{c.name}</p>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{countFor(c.id)} {countFor(c.id) === 1 ? 'entry' : 'entries'}</span>
                    {c.goal && (
                      <span className="flex items-center gap-0.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                        <Target className="h-3 w-3" />
                        {c.goal.minutes}m / {c.goal.period}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => setEditing({ id: c.id, name: c.name, color: c.color })}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget({ id: c.id, name: c.name })}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      {(creating || editing) && (
        <CategoryModal
          initial={editing ?? undefined}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSave={(name, color, goal) => {
            if (editing) {
              updateCategory(editing.id, { name, color, goal });
            } else {
              addCategory({ name, color, goal });
            }
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        message={
          countFor(deleteTarget?.id ?? '') > 0
            ? `This category has ${countFor(deleteTarget?.id ?? '')} entr${countFor(deleteTarget?.id ?? '') === 1 ? 'y' : 'ies'}. Choose how to handle them below.`
            : 'This category has no entries and can be safely deleted.'
        }
        confirmLabel="Delete category"
        danger
        onConfirm={() => {
          if (!deleteTarget) return;
          if (countFor(deleteTarget.id) > 0 && reassignTo) {
            deleteCategory(deleteTarget.id, 'reassign', reassignTo);
          } else {
            deleteCategory(deleteTarget.id, 'delete');
          }
          setDeleteTarget(null);
          setReassignTo('');
        }}
        onCancel={() => {
          setDeleteTarget(null);
          setReassignTo('');
        }}
      >
        {deleteTarget && countFor(deleteTarget.id) > 0 && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-500">
              Reassign entries to another category:
            </label>
            <CategorySelect
              value={reassignTo || null}
              onChange={(id) => setReassignTo(id ?? '')}
              categories={otherCats(deleteTarget.id).map((c) => ({ id: c.id, name: c.name, color: c.color }))}
              allowNone
              noneLabel="— Delete entries too —"
            />
            <p className="text-xs text-slate-400">
              Pick a category to move the entries, or leave it to delete them along with the category.
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}

function CategoryModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: { id: string; name: string; color: string; goal?: { minutes: number; period: 'daily' | 'weekly' } | null };
  onClose: () => void;
  onSave: (name: string, color: string, goal: { minutes: number; period: 'daily' | 'weekly' } | null) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? PALETTE[0]);
  const [goalEnabled, setGoalEnabled] = useState(!!initial?.goal);
  const [goalMinutes, setGoalMinutes] = useState(initial?.goal?.minutes ?? 30);
  const [goalPeriod, setGoalPeriod] = useState<'daily' | 'weekly'>(initial?.goal?.period ?? 'daily');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-800">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{initial ? 'Edit Category' : 'New Category'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-500">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Reading"
              autoFocus
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-500">Goal</label>
              <button
                type="button"
                onClick={() => setGoalEnabled((v) => !v)}
                className={`relative h-5 w-9 rounded-full transition ${goalEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${goalEnabled ? 'left-[18px]' : 'left-0.5'}`} />
              </button>
            </div>
            {goalEnabled && (
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <input
                  type="number"
                  min={1}
                  value={goalMinutes}
                  onChange={(e) => setGoalMinutes(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <span className="text-sm text-slate-500">minutes</span>
                <select
                  value={goalPeriod}
                  onChange={(e) => setGoalPeriod(e.target.value as 'daily' | 'weekly')}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="daily">per day</option>
                  <option value="weekly">per week</option>
                </select>
              </div>
            )}
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-500">Color</label>
            <div className="flex flex-wrap gap-2">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                    color === c ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-800' : ''
                  }`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-8 w-12 cursor-pointer rounded border border-slate-200 dark:border-slate-700"
              />
              <span className="text-sm text-slate-400">Custom color</span>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">Cancel</button>
          <button
            onClick={() => name.trim() && onSave(name.trim(), color, goalEnabled ? { minutes: goalMinutes, period: goalPeriod } : null)}
            disabled={!name.trim()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
          >
            <Check className="h-4 w-4" /> Save
          </button>
        </div>
      </div>
    </div>
  );
}
