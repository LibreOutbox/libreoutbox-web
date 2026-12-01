import type { Metadata } from "next";
import { Suspense } from "react";

import { AudiencesPage } from "@/features/audiences/components/audiences-page";

export const metadata: Metadata = { title: "Audiences" };

export default function Page() {
  return (
    <Suspense>
      <AudiencesPage />
    </Suspense>
  );
}
