import type { Metadata } from "next";
import { Suspense } from "react";

import { ConsentView } from "@/features/mcp/components/consent-view";

export const metadata: Metadata = {
  title: "Connect an app",
  referrer: "no-referrer",
};

export default function Page() {
  return (
    <Suspense>
      <ConsentView />
    </Suspense>
  );
}
