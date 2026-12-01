import type { Metadata } from "next";

import { SetupView } from "@/features/auth/components/setup-view";

export const metadata: Metadata = { title: "Set up" };

export default function SetupPage() {
  return <SetupView />;
}
