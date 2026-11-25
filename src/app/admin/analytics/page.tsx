import ProtectedDashboard from "@/components/admin/ProtectedDashboard";

export const dynamic = "force-dynamic";

export default function AnalyticsPage() {
  return <ProtectedDashboard initialTab="analytics" />;
}
