import { Role } from '@/lib/types';

const ROLE_STYLES: Record<Role, string> = {
  ADMIN: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200',
  MANAGER: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  CLIENT: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${ROLE_STYLES[role]}`}
    >
      {role}
    </span>
  );
}
