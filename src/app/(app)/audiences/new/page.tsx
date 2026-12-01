import type { Metadata } from "next";

import { AudienceEditor } from "@/features/audiences/components/audience-editor";

export const metadata: Metadata = { title: "New audience" };

export default function Page() {
  return <AudienceEditor />;
}
