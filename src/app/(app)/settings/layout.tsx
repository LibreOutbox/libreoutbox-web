import type { ReactNode } from "react";

import { PageHeader } from "@/components/page-header";
import { SettingsAccessGate } from "@/components/settings-access-gate";
import { SettingsNav } from "@/components/settings-nav";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <SettingsAccessGate>{children}</SettingsAccessGate>
    </>
  );
}
