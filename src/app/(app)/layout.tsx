import type { ReactNode } from "react";

import { QuickSearch } from "@/features/search/components/quick-search";
import { AppShell } from "@/features/shell/components/app-shell";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell search={<QuickSearch />}>{children}</AppShell>;
}
