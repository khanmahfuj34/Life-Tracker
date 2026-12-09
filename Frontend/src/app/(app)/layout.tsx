import { AuthGuard } from '@/components/auth/auth-guard';
import { AppShell } from '@/components/layout/app-shell';

export default function AppSectionLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard mode="protected">
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
