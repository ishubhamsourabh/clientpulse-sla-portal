import { ProjectStatus, TicketPriority, TicketStatus } from '@/lib/types';

const TICKET_STATUS_STYLES: Record<TicketStatus, string> = {
  OPEN: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  BREACHED: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'
};

const TICKET_STATUS_DOTS: Record<TicketStatus, string> = {
  OPEN: 'bg-sky-500',
  IN_PROGRESS: 'bg-amber-500',
  RESOLVED: 'bg-emerald-500',
  BREACHED: 'bg-rose-500'
};

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  LOW: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
  MEDIUM: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200',
  HIGH: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200',
  CRITICAL: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'
};

const PROJECT_STATUS_STYLES: Record<ProjectStatus, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  ON_HOLD: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  COMPLETED: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${TICKET_STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${TICKET_STATUS_DOTS[status]}`} />
      {status.replace('_', ' ')}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${PRIORITY_STYLES[priority]}`}
    >
      {priority}
    </span>
  );
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${PROJECT_STATUS_STYLES[status]}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}
