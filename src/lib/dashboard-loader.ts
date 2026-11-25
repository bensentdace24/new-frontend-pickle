import { createDashboardSnapshot } from "@/lib/pickleball-adapters";
import { requestLaravel } from "@/lib/laravel-api";
import type { DashboardSnapshot } from "@/services/api";

export async function loadDashboardSnapshot(
  token: string,
  includeDetails = true,
): Promise<DashboardSnapshot> {
  const [dashboard, completedGames, rankings, analytics] = await Promise.all([
    requestLaravel("dashboard", { token }),
    includeDetails ? requestLaravel("games?status=completed", { token }) : Promise.resolve([]),
    includeDetails ? requestLaravel("rankings", { token }) : Promise.resolve([]),
    includeDetails ? requestLaravel("analytics", { token }) : Promise.resolve(null),
  ]);

  return createDashboardSnapshot(dashboard, completedGames, rankings, analytics);
}
