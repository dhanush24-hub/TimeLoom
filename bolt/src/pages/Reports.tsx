import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { BarChart3, TrendingUp, PieChart as PieIcon, Award, Flame, Clock } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { Card, PageHeader } from '@/components/Shell';
import { EmptyState } from '@/components/EmptyState';
import { CategoryDot } from '@/components/CategoryDot';
import {
  minutesByCategory,
  dailyTotalsLastDays,
  mostProductiveDay,
  longestStreak,
  totalMinutes,
  categoryStreak,
  formatHM,
} from '@/lib/stats';
import {
  isThisWeek,
  fromISODate,
  longDate,
} from '@/lib/time';

export function Reports() {
  const { categories, entries } = useData();
  const [range, setRange] = useState<'week' | 'month'>('week');

  const rangeEntries = useMemo(() => {
    if (range === 'week') return entries.filter((e) => isThisWeek(e.date));
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return entries.filter((e) => fromISODate(e.date) >= monthStart);
  }, [entries, range]);

  const byCat = minutesByCategory(rangeEntries);
  const barData = categories
    .map((c) => ({ name: c.name, minutes: byCat.get(c.id) ?? 0, color: c.color }))
    .filter((d) => d.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);

  const trendData = useMemo(() => dailyTotalsLastDays(entries, 14), [entries]);

  const pieData = categories
    .map((c) => ({ name: c.name, value: byCat.get(c.id) ?? 0, color: c.color }))
    .filter((d) => d.value > 0);

  const totalAll = totalMinutes(entries);
  const best = mostProductiveDay(entries);
  const streak = longestStreak(entries);

  const hasData = entries.length > 0;

  if (!hasData) {
    return (
      <div>
        <PageHeader title="Reports" subtitle="Visualize how you spend your time." />
        <EmptyState
          icon={BarChart3}
          title="No data to report yet"
          message="Log some time entries and your charts and summaries will appear here."
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Visualize how you spend your time."
        action={
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {(['week', 'month'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  range === r
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {r === 'week' ? 'This Week' : 'This Month'}
              </button>
            ))}
          </div>
        }
      />

      {/* Summary cards */}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={Award} label="Most Productive Day" value={best.date ? longDate(best.date).split(',').slice(0, 2).join(',') : '—'} sub={best.date ? formatHM(best.minutes) : undefined} tint="amber" />
        <SummaryCard icon={Flame} label="Longest Streak" value={`${streak} day${streak === 1 ? '' : 's'}`} tint="orange" />
        <SummaryCard icon={Clock} label="All-time Total" value={formatHM(totalAll)} tint="blue" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Bar chart */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <BarChart3 className="h-4 w-4 text-slate-400" /> Time per Category
          </h3>
          {barData.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">No data in this range.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} className="fill-slate-400" />
                <YAxis tickFormatter={(v) => formatHM(Number(v))} tick={{ fontSize: 12 }} className="fill-slate-400" />
                <Tooltip
                  formatter={(v) => [formatHM(Number(v)), 'Time']}
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="minutes" radius={[6, 6, 0, 0]}>
                  {barData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Pie chart */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <PieIcon className="h-4 w-4 text-slate-400" /> Category Distribution
          </h3>
          {pieData.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">No data in this range.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatHM(Number(v))} contentStyle={{ borderRadius: 12, border: 'none' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Trend chart */}
        <Card className="lg:col-span-2">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <TrendingUp className="h-4 w-4 text-slate-400" /> Daily Total — Last 14 Days
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} className="fill-slate-400" />
              <YAxis tickFormatter={(v) => formatHM(Number(v))} tick={{ fontSize: 12 }} className="fill-slate-400" />
              <Tooltip formatter={(v) => [formatHM(Number(v)), 'Time']} contentStyle={{ borderRadius: 12, border: 'none' }} />
              <Area
                type="monotone"
                dataKey="minutes"
                stroke="#3b82f6"
                strokeWidth={2.5}
                fill="url(#trendGrad)"
                dot={{ r: 3, fill: '#3b82f6' }}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Category streaks */}
        <Card className="lg:col-span-2">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <Flame className="h-4 w-4 text-orange-400" /> Category Streaks
          </h3>
          {categories.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No categories yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {categories.map((c) => {
                const streak = categoryStreak(entries, c.id);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <CategoryDot color={c.color} size={10} />
                      <span className="text-sm font-medium">{c.name}</span>
                    </div>
                    <span
                      className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        streak > 0
                          ? 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400'
                          : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                      }`}
                    >
                      <Flame className="h-3 w-3" />
                      {streak > 0 ? `${streak} day${streak === 1 ? '' : 's'}` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  sub,
  tint,
}: {
  icon: typeof Award;
  label: string;
  value: string;
  sub?: string;
  tint: 'amber' | 'orange' | 'blue';
}) {
  const tints: Record<string, string> = {
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    orange: 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
  };
  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tints[tint]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400">{label}</p>
          <p className="truncate text-lg font-bold leading-tight">{value}</p>
          {sub && <p className="text-xs text-slate-400">{sub}</p>}
        </div>
      </div>
    </Card>
  );
}
