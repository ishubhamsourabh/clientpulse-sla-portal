import { cookies } from 'next/headers';
import { UserProfile } from './types';

function getInternalApiBaseUrl(): string {
  const raw =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:4000/api';
  return raw.replace(/\/$/, '');
}

export async function serverApiFetch<T>(path: string): Promise<T | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  if (!cookieHeader) {
    return null;
  }

  try {
    const response = await fetch(`${getInternalApiBaseUrl()}${path}`, {
      headers: {
        Cookie: cookieHeader
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<UserProfile | null> {
  const result = await serverApiFetch<{ user: UserProfile }>('/auth/me');
  return result?.user ?? null;
}
