import type { Metadata } from "next";

import { CollapseAppSidebar } from "@/components/collapse-app-sidebar";
import { PartialEditorPage } from "@/features/templates/components/partial-editor-page";

export const metadata: Metadata = { title: "Edit partial" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <>
      <CollapseAppSidebar />
      <PartialEditorPage id={id} />
    </>
  );
}
