import type { Metadata } from "next";
import { Suspense } from "react";

import { AcceptInvitationView } from "@/features/auth/components/accept-invitation-view";

export const metadata: Metadata = { title: "Accept invitation", referrer: "no-referrer" };

export default function AcceptInvitationPage() {
  return (
    <Suspense>
      <AcceptInvitationView />
    </Suspense>
  );
}
