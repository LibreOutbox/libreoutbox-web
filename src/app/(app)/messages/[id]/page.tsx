import type { Metadata } from "next";

import { MessageDetail } from "@/features/messages/components/message-detail";

export const metadata: Metadata = { title: "Message" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <MessageDetail id={id} />;
}
