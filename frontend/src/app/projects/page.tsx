import { redirect } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { ProjectsClient } from '@/components/ProjectsClient';
import { getServerSession, serverApiFetch } from '@/lib/server-api';
import { ProjectItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const user = await getServerSession();
  if (!user) {
    redirect('/login');
  }

  const projectsRes = await serverApiFetch<{ data: ProjectItem[] }>('/projects');

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ProjectsClient initialProjects={projectsRes?.data ?? []} userRole={user.role} />
      </main>
    </div>
  );
}
