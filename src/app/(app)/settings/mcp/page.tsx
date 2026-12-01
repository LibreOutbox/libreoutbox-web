import type { Metadata } from "next";

import { McpConnectionsPage } from "@/features/mcp/components/mcp-connections-page";

export const metadata: Metadata = { title: "MCP connections" };

export default function Page() {
  return <McpConnectionsPage />;
}
