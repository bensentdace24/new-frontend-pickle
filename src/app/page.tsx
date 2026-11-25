import ProtectedDashboard from "@/components/admin/ProtectedDashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  return <ProtectedDashboard initialTab="dashboard" />;
}
