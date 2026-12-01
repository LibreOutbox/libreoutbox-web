import type { Metadata } from "next";
import { Suspense } from "react";

import { SequenceRunsPage } from "@/features/sequences/components/sequence-runs-page";

export const metadata: Metadata = { title: "Sequence runs" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <Suspense>
      <SequenceRunsPage id={id} />
    </Suspense>
  );
}
