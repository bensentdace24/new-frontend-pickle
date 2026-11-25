import ProtectedDashboard from "@/components/admin/ProtectedDashboard";

export const dynamic = "force-dynamic";

export default function HistoryPage() {
  return <ProtectedDashboard initialTab="history" />;
}
