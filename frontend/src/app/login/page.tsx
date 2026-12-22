'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';

const DEMO_ACCOUNTS = [
  {
    role: 'ADMIN',
    label: 'Admin Demo',
    name: 'Elena Vance',
    email: 'admin@clientpulse.io',
    description: 'Full control: projects, SLA status, audit logs'
  },
  {
    role: 'MANAGER',
    label: 'Manager Demo',
    name: 'Marcus Chen',
    email: 'manager@clientpulse.io',
    description: 'Create projects, triage & resolve tickets, audit logs'
  },
  {
    role: 'CLIENT',
    label: 'Client Demo',
    name: 'Sarah Jenkins',
    email: 'client@clientpulse.io',
    description: 'Submit tickets & view SLA metrics (RBAC enforced)'
  }
];

const DEMO_PASSWORD = 'Password123!';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@clientpulse.io');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function performLogin(targetEmail: string, targetPassword: string, key: string) {
    setLoading(key);
    setError(null);
    try {
      await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, password: targetPassword })
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(null);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void performLogin(email, password, 'form');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-200/50 md:grid md:grid-cols-12">
        {/* Left brand panel */}
        <div className="flex flex-col justify-between bg-slate-900 p-8 text-white md:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold tracking-tight">ClientPulse</p>
                <p className="text-xs text-slate-400">Enterprise SLA Operations</p>
              </div>
            </div>

            <h1 className="mt-10 text-2xl font-bold leading-snug tracking-tight">
              Multi-tenant SLA tracking built for enterprise reliability.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Monitor breach risks in real time, enforce strict RBAC across organizations, and
              maintain an atomic audit trail for every ticket transition.
            </p>
          </div>

          <div className="mt-10 space-y-3 border-t border-slate-800 pt-6 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>HttpOnly JWT cookies & tenant-scoped Prisma queries</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Atomic ticket + audit log writes via $transaction</span>
            </div>
          </div>
        </div>

        {/* Right login + demo role switcher */}
        <div className="p-8 md:col-span-7 md:p-10">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Sign in to your workspace</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your credentials or switch roles instantly with a demo account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Work Email
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  placeholder="you@company.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading === 'form' ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              1-Click Demo Role Login (Password: {DEMO_PASSWORD})
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.role}
                  type="button"
                  disabled={loading !== null}
                  onClick={() => void performLogin(account.email, DEMO_PASSWORD, account.role)}
                  className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/60 disabled:opacity-60"
                >
                  <span className="text-xs font-bold text-indigo-700">
                    {loading === account.role ? 'Signing in...' : account.label}
                  </span>
                  <span className="mt-1 text-xs font-semibold text-slate-800">{account.name}</span>
                  <span className="mt-1 text-[11px] leading-snug text-slate-500">
                    {account.description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
