import { getCurrentUser } from "@/lib/session";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata = {
  title: "Write a letter worth opening",
  description: "Turn your thoughts into a real-feeling letter, seal it, and send it privately.",
};

export default async function Home() {
  const user = await getCurrentUser();
  return <LandingPage isAuthenticated={Boolean(user)} />;
}
