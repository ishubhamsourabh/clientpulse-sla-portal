import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileClock,
  Layers
} from 'lucide-react';
import { PriorityBreakdownChart } from '@/components/AnalyticsCharts';
import { Navbar } from '@/components/Navbar';
import { RoleBadge } from '@/components/RoleBadge';
import { formatShortDate, humanizeAction } from '@/lib/format';
import { getServerSession, serverApiFetch } from '@/lib/server-api';
import { AuditLogItem, SlaAnalytics } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getServerSession();
  if (!user) {
    redirect('/login');
  }

  const canViewAuditLogs = user.role === 'ADMIN' || user.role === 'MANAGER';

  const [analytics, auditRes] = await Promise.all([
    serverApiFetch<SlaAnalytics>('/analytics/sla'),
    canViewAuditLogs
      ? serverApiFetch<{ data: AuditLogItem[] }>('/audit-logs?limit=8')
      : Promise.resolve(null)
  ]);

  const metrics: SlaAnalytics = analytics ?? {
    organization: user.organization,
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    breached: 0,
    slaCompliancePercent: 100,
    avgResolutionHours: 0,
    priorityBreakdown: []
  };

  const auditLogs = auditRes?.data ?? [];

  const kpis = [
    {
      label: 'Total Tickets',
      value: String(metrics.total),
      subtitle: `${metrics.open + metrics.inProgress} active · ${metrics.resolved} resolved`,
      icon: Layers,
      accent: 'bg-indigo-50 text-indigo-600'
    },
    {
      label: 'SLA Compliance',
      value: `${metrics.slaCompliancePercent.toFixed(1)}%`,
      subtitle: `Target baseline: ${user.organization.slaTargetHours}h`,
      icon: CheckCircle2,
      accent:
        metrics.slaCompliancePercent >= 80
          ? 'bg-emerald-50 text-emerald-600'
          : 'bg-amber-50 text-amber-600'
    },
    {
      label: 'Breached / Overdue',
      value: String(metrics.breached),
      subtitle: metrics.breached > 0 ? 'Requires immediate escalation' : 'All tickets within SLA',
      icon: AlertTriangle,
      accent: metrics.breached > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
    },
    {
      label: 'Avg Resolution Time',
      value: `${metrics.avgResolutionHours.toFixed(1)}h`,
      subtitle: `Across ${metrics.resolved} resolved ticket${metrics.resolved === 1 ? '' : 's'}`,
      icon: Clock,
      accent: 'bg-sky-50 text-sky-600'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Server-Rendered SLA Snapshot · {user.organization.name}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Live operational health across all tenant-scoped projects and support queues.
            </p>
          </div>

          <Link
            href="/tickets"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            Open Ticket Board
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">{kpi.label}</p>
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{kpi.value}</p>
                <p className="mt-1 text-xs text-slate-500">{kpi.subtitle}</p>
              </div>
            );
          })}
        </section>

        {/* Priority Breakdown Chart + Recent Audit Logs */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Priority Breakdown & SLA Health
                </h2>
                <p className="text-xs text-slate-500">
                  Distribution of resolved, active, and breached tickets by severity
                </p>
              </div>
            </div>

            {metrics.priorityBreakdown.length > 0 ? (
              <PriorityBreakdownChart data={metrics.priorityBreakdown} />
            ) : (
              <p className="py-10 text-center text-sm text-slate-500">No ticket data available yet.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Recent Audit Logs</h2>
                <p className="text-xs text-slate-500">
                  Immutable event log recorded inside database transactions
                </p>
              </div>
              <FileClock className="h-5 w-5 text-slate-400" />
            </div>

            {!canViewAuditLogs ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">Restricted to Admin & Manager</p>
                <p className="mt-1 text-xs text-slate-500">
                  Audit trail visibility is enforced server-side via RBAC middleware (HTTP 403 for
                  CLIENT role).
                </p>
              </div>
            ) : auditLogs.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">No audit entries recorded yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {auditLogs.map((log) => {
                  const title =
                    typeof log.metadata?.title === 'string'
                      ? log.metadata.title
                      : typeof log.metadata?.name === 'string'
                        ? log.metadata.name
                        : log.entityId;
                  return (
                    <li key={log.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {humanizeAction(log.action)}
                          </span>
                          <RoleBadge role={log.actor.role} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600">{title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          by {log.actor.name} · {log.entityType}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatShortDate(log.createdAt)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
