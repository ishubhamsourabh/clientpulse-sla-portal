import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getServerSession();
  if (user) {
    redirect('/dashboard');
  }
  redirect('/login');
}
