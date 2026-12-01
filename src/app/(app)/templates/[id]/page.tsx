import type { Metadata } from "next";

import { CollapseAppSidebar } from "@/components/collapse-app-sidebar";
import { TemplateWorkspacePage } from "@/features/templates/components/template-workspace-page";

export const metadata: Metadata = { title: "Edit template" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <>
      <CollapseAppSidebar />
      <TemplateWorkspacePage id={id} />
    </>
  );
}
