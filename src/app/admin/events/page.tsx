import ProtectedDashboard from "@/components/admin/ProtectedDashboard";

export const dynamic = "force-dynamic";

export default function EventsPage() {
  return <ProtectedDashboard initialTab="events" />;
}
