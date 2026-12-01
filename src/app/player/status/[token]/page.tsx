import type { Metadata } from "next";
import PlayerQueueStatus from "@/components/player/PlayerQueueStatus";

export const metadata: Metadata = {
  title: "Your Queue Status | MJ Pickle Hub",
  robots: { index: false, follow: false },
};

export default async function PlayerStatusPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <PlayerQueueStatus token={token} />;
}
