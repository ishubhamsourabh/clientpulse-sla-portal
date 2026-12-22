'use client';

import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { OrgMember, ProjectItem, TicketItem, TicketPriority } from '@/lib/types';

export function CreateTicketModal({
  open,
  projects,
  members,
  slaTargetHours,
  onClose,
  onCreated
}: {
  open: boolean;
  projects: ProjectItem[];
  members: OrgMember[];
  slaTargetHours: number;
  onClose: () => void;
  onCreated: (ticket: TicketItem) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const [assigneeId, setAssigneeId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const effectiveProjectId = projectId || projects[0]?.id || '';
  const slaHoursPreview = Math.max(
    1,
    slaTargetHours *
      (priority === 'CRITICAL' ? 0.25 : priority === 'HIGH' ? 0.5 : priority === 'MEDIUM' ? 1 : 2)
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!effectiveProjectId) {
      setError('Please select a project first.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await apiFetch<{ data: TicketItem }>('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          priority,
          projectId: effectiveProjectId,
          assigneeId: assigneeId || null
        })
      });
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      setAssigneeId('');
      onCreated(res.data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Create SLA Ticket</h2>
            <p className="text-sm text-slate-500">
              Deadline is auto-computed from org SLA target ({slaTargetHours}h) & priority.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="ticket-title" className="block text-sm font-medium text-slate-700">
              Title
            </label>
            <input
              id="ticket-title"
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Webhook delivery retries failing on checkout"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ticket-desc" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="ticket-desc"
              required
              minLength={5}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe reproduction steps, affected services, and business impact..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ticket-project" className="block text-sm font-medium text-slate-700">
                Project
              </label>
              <select
                id="ticket-project"
                value={effectiveProjectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {projects.length === 0 ? (
                  <option value="">No projects available</option>
                ) : (
                  projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="ticket-priority" className="block text-sm font-medium text-slate-700">
                Priority <span className="text-xs font-normal text-indigo-600">(SLA: {slaHoursPreview}h)</span>
              </label>
              <select
                id="ticket-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                <option value="LOW">Low ({Math.max(1, slaTargetHours * 2)}h SLA)</option>
                <option value="MEDIUM">Medium ({slaTargetHours}h SLA)</option>
                <option value="HIGH">High ({Math.max(1, slaTargetHours * 0.5)}h SLA)</option>
                <option value="CRITICAL">Critical ({Math.max(1, slaTargetHours * 0.25)}h SLA)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ticket-assignee" className="block text-sm font-medium text-slate-700">
              Assignee (optional)
            </label>
            <select
              id="ticket-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.role})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || projects.length === 0}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
