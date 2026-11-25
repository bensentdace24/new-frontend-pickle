import ProtectedDashboard from "@/components/admin/ProtectedDashboard";

export const dynamic = "force-dynamic";

export default function RankingsPage() {
  return <ProtectedDashboard initialTab="rankings" />;
}
