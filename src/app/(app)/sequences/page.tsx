import type { Metadata } from "next";
import { Suspense } from "react";

import { SequencesPage } from "@/features/sequences/components/sequences-page";

export const metadata: Metadata = { title: "Sequences" };

export default function Page() {
  return (
    <Suspense>
      <SequencesPage />
    </Suspense>
  );
}
