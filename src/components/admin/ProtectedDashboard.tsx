import AdminDashboard, { type DashboardTab } from "@/components/admin/AdminDashboard";
import LoginForm from "@/components/admin/LoginForm";
import { getStaffToken, LaravelApiError, requestLaravel } from "@/lib/laravel-api";
import { loadDashboardSnapshot } from "@/lib/dashboard-loader";
import type { StaffUser } from "@/services/api";

export default async function ProtectedDashboard({
  initialTab,
}: {
  initialTab: DashboardTab;
}) {
  const token = await getStaffToken();
  if (!token) {
    return <LoginForm />;
  }

  try {
    const [staff, snapshot] = await Promise.all([
      requestLaravel<StaffUser>("auth/me", { token }),
      loadDashboardSnapshot(token, initialTab !== "dashboard"),
    ]);
    return <AdminDashboard initialSnapshot={snapshot} initialTab={initialTab} staffName={staff.name} />;
  } catch (error) {
    if (error instanceof LaravelApiError && error.status === 401) {
      return <LoginForm message="Your session expired. Please sign in again." />;
    }
    return (
      <LoginForm
        message={error instanceof Error ? error.message : "Unable to connect to the Laravel API."}
      />
    );
  }
}
