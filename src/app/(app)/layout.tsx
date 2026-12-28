import type { ReactNode } from "react";

import { QuickSearch } from "@/features/search/components/quick-search";
import { AppShell } from "@/features/shell/components/app-shell";
import { UpdateNotice } from "@/features/system/components/update-notice";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell search={<QuickSearch />} notice={<UpdateNotice />}>
      {children}
    </AppShell>
  );
}
