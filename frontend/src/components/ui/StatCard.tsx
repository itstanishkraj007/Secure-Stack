import { TrendingDown, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: ReactNode;
  trend?: string;
  trendColor?: 'green' | 'amber' | 'red' | 'gray' | 'blue' | 'mint';
  borderAccent?: string;
}

export default function StatCard({
  label,
  value,
  sublabel,
  icon,
  trend,
  trendColor = 'green',
}: StatCardProps) {
  const isUp = trendColor === 'green' || trendColor === 'mint' || trendColor === 'blue';
  const isDown = trendColor === 'red';

  const trendBadgeClass = {
    green: 'text-emerald-900 bg-emerald-50 border border-emerald-300',
    mint: 'text-emerald-900 bg-emerald-50 border border-emerald-300',
    blue: 'text-sky-900 bg-sky-50 border border-sky-300',
    amber: 'text-amber-900 bg-amber-50 border border-amber-300',
    red: 'text-rose-900 bg-rose-50 border border-rose-300',
    gray: 'text-slate-800 bg-slate-100 border border-slate-300',
  }[trendColor];

  return (
    <div className="card flex flex-col justify-between p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">{label}</span>
        {icon && (
          <div
            className="rounded-lg bg-emerald-50 p-1.5 text-emerald-800 border border-emerald-200"
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>

      <div className="my-3 flex items-baseline justify-between gap-2">
        <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">{value}</div>
        {trend && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${trendBadgeClass}`}
          >
            {isUp && <TrendingUp size={12} aria-hidden="true" />}
            {isDown && <TrendingDown size={12} aria-hidden="true" />}
            <span>{trend}</span>
          </span>
        )}
      </div>

      {sublabel && (
        <div className="border-t border-slate-200 pt-2 text-xs font-medium text-slate-600 truncate">
          {sublabel}
        </div>
      )}
    </div>
  );
}
