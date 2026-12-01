import type { Metadata } from "next";
import PlayerRegistrationForm from "@/components/player/PlayerRegistrationForm";

export const metadata: Metadata = {
  title: "Join the Queue | MJ Pickle Hub",
  description: "Register for a pickleball spot and track your queue status.",
};

export default function PlayerRegistrationPage() {
  return <PlayerRegistrationForm />;
}
