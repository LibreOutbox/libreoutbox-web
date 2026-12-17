"use client";

import { Bot } from "lucide-react";

import { InfoTip } from "@/components/info-tip";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getClientRuntimeEnv } from "@/config/runtime-env";

import { mcpUrl } from "../lib/redirect";
import { CodeLine } from "./code-line";

/** How to connect Claude, ChatGPT and other MCP clients. */
export function ConnectInstructions() {
  const env = getClientRuntimeEnv();
  const url = mcpUrl(env.apiUrl, env.mcpUrl);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="size-4" aria-hidden /> Connect an AI assistant{" "}
          <InfoTip term="mcp" label="About MCP" />
        </CardTitle>
        <CardDescription>
          Assistants sign in with OAuth in your browser. API keys do not work for MCP.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <p className="text-sm font-medium">MCP server URL</p>
          <CodeLine value={url} label="Copy MCP URL" />
        </div>
        <Tabs defaultValue="claude">
          <TabsList className="flex-wrap">
            <TabsTrigger value="claude">Claude</TabsTrigger>
            <TabsTrigger value="claude-code">Claude Code</TabsTrigger>
            <TabsTrigger value="chatgpt">ChatGPT</TabsTrigger>
            <TabsTrigger value="other">Others</TabsTrigger>
          </TabsList>
          <TabsContent value="claude" className="space-y-1 text-sm text-muted-foreground">
            <p>Settings → Connectors → Add custom connector, then paste the MCP URL.</p>
            <p>Claude opens this dashboard to sign in; approve the workspace and permissions.</p>
          </TabsContent>
          <TabsContent value="claude-code" className="space-y-2 text-sm text-muted-foreground">
            <CodeLine
              value={`claude mcp add --transport http libreoutbox ${url}`}
              label="Copy command"
            />
            <p>Then run /mcp in Claude Code and choose Authenticate.</p>
          </TabsContent>
          <TabsContent value="chatgpt" className="space-y-1 text-sm text-muted-foreground">
            <p>
              Settings → Apps &amp; Connectors → Create (developer mode). Enter the MCP URL and
              choose OAuth authentication.
            </p>
          </TabsContent>
          <TabsContent value="other" className="space-y-1 text-sm text-muted-foreground">
            <p>Other MCP clients: add the URL and sign in once in the browser.</p>
            <p>
              The client must identify itself with an OAuth client ID metadata document (an HTTPS
              URL as its client ID); dynamic client registration is not supported.
            </p>
            <p>Cloud assistants need the server on public HTTPS.</p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
