'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FolderKanban, Plus, ShieldAlert } from 'lucide-react';
import { formatShortDate } from '@/lib/format';
import { ProjectItem, Role } from '@/lib/types';
import { CreateProjectModal } from './CreateProjectModal';
import { ProjectStatusBadge } from './StatusBadge';

export function ProjectsClient({
  initialProjects,
  userRole
}: {
  initialProjects: ProjectItem[];
  userRole: Role;
}) {
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [modalOpen, setModalOpen] = useState(false);

  const canManage = userRole === 'ADMIN' || userRole === 'MANAGER';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Active client delivery streams and ticket SLA health scoped to your tenant.
          </p>
        </div>

        {canManage ? (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500">
            <ShieldAlert className="h-4 w-4 text-slate-400" />
            Read-only for CLIENT role
          </div>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FolderKanban className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">No projects yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            {canManage
              ? 'Create your first project to organize SLA tickets and track compliance.'
              : 'No projects have been shared with your workspace yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const stats = project.stats ?? {
              totalTickets: 0,
              openTickets: 0,
              breachedTickets: 0,
              resolvedTickets: 0
            };

            return (
              <div
                key={project.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <FolderKanban className="h-5 w-5" />
                    </div>
                    <ProjectStatusBadge status={project.status} />
                  </div>

                  <h2 className="mt-4 text-lg font-semibold text-slate-900">{project.name}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {project.description}
                  </p>
                </div>

                <div className="mt-6">
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                    <div>
                      <p className="text-xs text-slate-500">Open</p>
                      <p className="mt-0.5 text-base font-bold text-slate-900">{stats.openTickets}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Resolved</p>
                      <p className="mt-0.5 text-base font-bold text-emerald-600">
                        {stats.resolvedTickets}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Breached</p>
                      <p
                        className={`mt-0.5 text-base font-bold ${
                          stats.breachedTickets > 0 ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {stats.breachedTickets}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                    <span>Created {formatShortDate(project.createdAt)}</span>
                    <Link
                      href={`/tickets?projectId=${project.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      View tickets
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(newProject) => {
          setProjects((prev) => [
            {
              ...newProject,
              stats: { totalTickets: 0, openTickets: 0, breachedTickets: 0, resolvedTickets: 0 }
            },
            ...prev
          ]);
        }}
      />
    </div>
  );
}
