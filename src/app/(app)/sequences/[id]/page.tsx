import type { Metadata } from "next";

import { CollapseAppSidebar } from "@/components/collapse-app-sidebar";
import { SequenceBuilderPage } from "@/features/sequences/components/sequence-builder-page";

export const metadata: Metadata = { title: "Sequence builder" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <>
      <CollapseAppSidebar />
      <SequenceBuilderPage id={id} />
    </>
  );
}
