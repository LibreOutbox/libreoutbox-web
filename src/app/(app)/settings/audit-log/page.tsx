import type { Metadata } from "next";
import { Suspense } from "react";

import { AuditLogPage } from "@/features/audit-log/components/audit-log-page";

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return (
    <Suspense>
      <AuditLogPage />
    </Suspense>
  );
}
