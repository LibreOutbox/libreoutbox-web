import type { Metadata } from "next";
import { Suspense } from "react";

import { SuppressionsPage } from "@/features/suppressions/components/suppressions-page";

export const metadata: Metadata = { title: "Suppressions" };

export default function Page() {
  return (
    <Suspense>
      <SuppressionsPage />
    </Suspense>
  );
}
