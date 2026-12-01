import type { Metadata } from "next";
import { Suspense } from "react";

import { WebhooksPage } from "@/features/webhooks/components/webhooks-page";

export const metadata: Metadata = { title: "Webhook endpoints" };

export default function Page() {
  return (
    <Suspense>
      <WebhooksPage />
    </Suspense>
  );
}
