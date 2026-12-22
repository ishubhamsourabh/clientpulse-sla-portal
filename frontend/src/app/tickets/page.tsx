import { redirect } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { TicketsClient } from '@/components/TicketsClient';
import { getServerSession, serverApiFetch } from '@/lib/server-api';
import { OrgMember, ProjectItem, TicketsResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function TicketsPage({
  searchParams
}: {
  searchParams: Promise<{ projectId?: string }>;
}) {
  const user = await getServerSession();
  if (!user) {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const initialProjectId = resolvedSearchParams.projectId;
  const query = new URLSearchParams({ page: '1', limit: '8' });
  if (initialProjectId) {
    query.set('projectId', initialProjectId);
  }

  const [ticketsRes, projectsRes, membersRes] = await Promise.all([
    serverApiFetch<TicketsResponse>(`/tickets?${query.toString()}`),
    serverApiFetch<{ data: ProjectItem[] }>('/projects'),
    serverApiFetch<{ data: OrgMember[] }>('/users')
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <TicketsClient
          initialTickets={ticketsRes?.data ?? []}
          initialPagination={
            ticketsRes?.pagination ?? { page: 1, limit: 8, total: 0, totalPages: 1 }
          }
          initialProjectId={initialProjectId}
          projects={projectsRes?.data ?? []}
          members={membersRes?.data ?? []}
          userRole={user.role}
          slaTargetHours={user.organization.slaTargetHours}
        />
      </main>
    </div>
  );
}
