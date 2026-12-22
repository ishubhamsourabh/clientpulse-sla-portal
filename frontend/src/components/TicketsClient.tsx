'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Ticket as TicketIcon
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import {
  OrgMember,
  PaginationMeta,
  ProjectItem,
  Role,
  TicketItem,
  TicketPriority,
  TicketStatus,
  TicketsResponse
} from '@/lib/types';
import { CreateTicketModal } from './CreateTicketModal';
import { PriorityBadge, TicketStatusBadge } from './StatusBadge';

const STATUS_FILTERS: Array<{ value: '' | TicketStatus; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'BREACHED', label: 'Breached' },
  { value: 'RESOLVED', label: 'Resolved' }
];

const PRIORITY_FILTERS: Array<{ value: '' | TicketPriority; label: string }> = [
  { value: '', label: 'All Priorities' },
  { value: 'CRITICAL', label: 'Critical' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' }
];

export function TicketsClient({
  initialTickets,
  initialPagination,
  initialProjectId,
  projects,
  members,
  userRole,
  slaTargetHours
}: {
  initialTickets: TicketItem[];
  initialPagination: PaginationMeta;
  initialProjectId?: string;
  projects: ProjectItem[];
  members: OrgMember[];
  userRole: Role;
  slaTargetHours: number;
}) {
  const [tickets, setTickets] = useState<TicketItem[]>(initialTickets);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [statusFilter, setStatusFilter] = useState<'' | TicketStatus>('');
  const [priorityFilter, setPriorityFilter] = useState<'' | TicketPriority>('');
  const [projectFilter, setProjectFilter] = useState<string>(initialProjectId ?? '');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(initialPagination.page);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const canUpdateStatus = userRole === 'ADMIN' || userRole === 'MANAGER';

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchTickets = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set('page', String(targetPage));
        params.set('limit', '8');
        if (statusFilter) params.set('status', statusFilter);
        if (priorityFilter) params.set('priority', priorityFilter);
        if (projectFilter) params.set('projectId', projectFilter);
        if (debouncedSearch) params.set('search', debouncedSearch);

        const res = await apiFetch<TicketsResponse>(`/tickets?${params.toString()}`);
        setTickets(res.data);
        setPagination(res.pagination);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load tickets');
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, priorityFilter, projectFilter, debouncedSearch]
  );

  useEffect(() => {
    if (!hasInteracted) return;
    void fetchTickets(page);
  }, [hasInteracted, page, fetchTickets]);

  async function handleStatusChange(ticketId: string, nextStatus: TicketStatus) {
    setUpdatingId(ticketId);
    setError(null);
    try {
      const res = await apiFetch<{ data: TicketItem }>(`/tickets/${ticketId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.data : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">SLA Ticket Board</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track client incidents, SLA deadlines, and atomic audit history across projects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Ticket
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setHasInteracted(true);
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search ticket title or description..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <select
            value={projectFilter}
            onChange={(e) => {
              setHasInteracted(true);
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            aria-label="Filter by project"
          >
            <option value="">All Projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((filter) => {
              const active = statusFilter === filter.value;
              return (
                <button
                  key={filter.label}
                  type="button"
                  onClick={() => {
                    setHasInteracted(true);
                    setStatusFilter(filter.value);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRIORITY_FILTERS.map((filter) => {
              const active = priorityFilter === filter.value;
              return (
                <button
                  key={filter.label}
                  type="button"
                  onClick={() => {
                    setHasInteracted(true);
                    setPriorityFilter(filter.value);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Tickets Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/80 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Ticket</th>
                <th className="px-4 py-3.5">Priority</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">SLA Deadline</th>
                <th className="px-4 py-3.5">Assignee</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 ${loading ? 'opacity-60' : ''}`}>
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <TicketIcon className="mx-auto h-9 w-9 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-900">No matching tickets</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Try adjusting your filters or create a new SLA ticket.
                    </p>
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => {
                  const isOverdue =
                    ticket.status === 'BREACHED' ||
                    (ticket.status !== 'RESOLVED' && new Date(ticket.dueAt).getTime() < Date.now());

                  return (
                    <tr key={ticket.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="max-w-md px-5 py-4">
                        <p className="font-semibold text-slate-900">{ticket.title}</p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                          {ticket.description}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-indigo-600">
                          {ticket.project.name}
                        </p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {canUpdateStatus ? (
                          <select
                            value={ticket.status}
                            disabled={updatingId === ticket.id}
                            onChange={(e) =>
                              void handleStatusChange(ticket.id, e.target.value as TicketStatus)
                            }
                            aria-label={`Change status for ${ticket.title}`}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-2xs focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-50"
                          >
                            <option value="OPEN">OPEN</option>
                            <option value="IN_PROGRESS">IN PROGRESS</option>
                            <option value="RESOLVED">RESOLVED</option>
                            <option value="BREACHED">BREACHED</option>
                          </select>
                        ) : (
                          <TicketStatusBadge status={ticket.status} />
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            ticket.status === 'RESOLVED'
                              ? 'text-emerald-600'
                              : isOverdue
                                ? 'text-rose-600'
                                : 'text-slate-600'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            {ticket.status === 'RESOLVED'
                              ? 'Completed'
                              : formatRelativeTime(ticket.dueAt)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {ticket.assignee ? (
                          <div className="text-xs">
                            <p className="font-medium text-slate-800">{ticket.assignee.name}</p>
                            <p className="text-slate-400">{ticket.assignee.role}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-600 sm:flex-row">
          <span>
            Showing <strong className="text-slate-900">{tickets.length}</strong> of{' '}
            <strong className="text-slate-900">{pagination.total}</strong> tickets · Page{' '}
            <strong className="text-slate-900">{pagination.page}</strong> of{' '}
            <strong className="text-slate-900">{pagination.totalPages}</strong>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => {
                setHasInteracted(true);
                setPage((p) => Math.max(1, p - 1));
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => {
                setHasInteracted(true);
                setPage((p) => Math.min(pagination.totalPages, p + 1));
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <CreateTicketModal
        open={modalOpen}
        projects={projects}
        members={members}
        slaTargetHours={slaTargetHours}
        onClose={() => setModalOpen(false)}
        onCreated={() => {
          setHasInteracted(true);
          setPage(1);
          void fetchTickets(1);
        }}
      />
    </div>
  );
}
