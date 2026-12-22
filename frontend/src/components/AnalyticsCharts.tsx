'use client';

import { PriorityBreakdownItem, TicketPriority } from '@/lib/types';

const PRIORITY_COLORS: Record<TicketPriority, { bar: string; badge: string; label: string }> = {
  CRITICAL: { bar: 'bg-rose-500', badge: 'text-rose-700 bg-rose-50', label: 'Critical' },
  HIGH: { bar: 'bg-orange-500', badge: 'text-orange-700 bg-orange-50', label: 'High' },
  MEDIUM: { bar: 'bg-indigo-500', badge: 'text-indigo-700 bg-indigo-50', label: 'Medium' },
  LOW: { bar: 'bg-slate-400', badge: 'text-slate-700 bg-slate-100', label: 'Low' }
};

export function PriorityBreakdownChart({
  data
}: {
  data: PriorityBreakdownItem[];
}) {
  const maxTotal = Math.max(1, ...data.map((d) => d.total));

  return (
    <div className="space-y-4">
      {data.map((item) => {
        const meta = PRIORITY_COLORS[item.priority];
        const widthPct = Math.round((item.total / maxTotal) * 100);
        const resolvedPct = item.total > 0 ? Math.round((item.resolved / item.total) * 100) : 0;
        const breachedPct = item.total > 0 ? Math.round((item.breached / item.total) * 100) : 0;

        return (
          <div key={item.priority} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${meta.badge}`}>
                  {meta.label}
                </span>
                <span className="text-xs text-slate-500">
                  {item.open} active · {item.resolved} resolved ·{' '}
                  <span className={item.breached > 0 ? 'font-semibold text-rose-600' : ''}>
                    {item.breached} breached
                  </span>
                </span>
              </div>
              <span className="font-semibold text-slate-900">{item.total}</span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              {item.total > 0 ? (
                <div
                  className="flex h-full overflow-hidden rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(widthPct, 8)}%` }}
                  title={`${meta.label}: ${item.total} total (${item.resolved} resolved, ${item.breached} breached)`}
                >
                  {resolvedPct > 0 && (
                    <div className="bg-emerald-500" style={{ width: `${resolvedPct}%` }} />
                  )}
                  {breachedPct > 0 && (
                    <div className="bg-rose-500" style={{ width: `${breachedPct}%` }} />
                  )}
                  {resolvedPct + breachedPct < 100 && (
                    <div
                      className={meta.bar}
                      style={{ width: `${100 - resolvedPct - breachedPct}%` }}
                    />
                  )}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          Resolved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
          Active (In SLA)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
          Breached / Overdue
        </span>
      </div>
    </div>
  );
}
