import { AuthGuard } from "@/features/auth/components/AuthGuard";
import { WorkspaceShell } from "@/features/dashboard/components/WorkspaceShell";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <WorkspaceShell>{children}</WorkspaceShell>
    </AuthGuard>
  );
}