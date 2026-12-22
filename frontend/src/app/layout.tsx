import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ClientPulse — Enterprise Client & SLA Operations Portal',
  description:
    'Multi-tenant enterprise SLA tracking, ticket management, RBAC access control, and audit logging portal.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
