"use client";

import { useState, type ReactNode } from "react";

import { ResizableSplit } from "@/components/resizable-split";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMediaQuery } from "@/hooks/use-media-query";

type EditorWorkspaceLayoutProps = {
  editor: ReactNode;
  preview: ReactNode;
  /** The side panel (preview data, details) and its tab label on small screens. */
  side?: ReactNode;
  sideLabel?: string;
  /** Whether the side panel is shown on wide screens (it is always a tab on small ones). */
  sideOpen?: boolean;
  /** Remembers the split ratio per editor kind in this browser. */
  storageKey: string;
};

type MobileTab = "edit" | "preview" | "side";

/** Below this width the panes become tabs. */
export const COMPACT_QUERY = "(max-width: 1023px)";

/**
 * The editor screens' body. Wide screens: editor and preview side by side with a resizable split,
 * plus an optional side panel, all filling the viewport height. Small screens: Edit, Preview and
 * side panel tabs. Every pane stays mounted, so editors keep their undo history and cursor.
 */
export function EditorWorkspaceLayout({
  editor,
  preview,
  side,
  sideLabel = "Data",
  sideOpen = true,
  storageKey,
}: EditorWorkspaceLayoutProps) {
  const compact = useMediaQuery(COMPACT_QUERY);
  const [tab, setTab] = useState<MobileTab>("edit");

  if (compact) {
    return (
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as MobileTab);
        }}
        className="gap-3"
      >
        <TabsList className="w-full">
          <TabsTrigger value="edit">Edit</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          {side ? <TabsTrigger value="side">{sideLabel}</TabsTrigger> : null}
        </TabsList>
        <TabsContent value="edit" forceMount className="data-[state=inactive]:hidden">
          {editor}
        </TabsContent>
        <TabsContent value="preview" forceMount className="data-[state=inactive]:hidden">
          {preview}
        </TabsContent>
        {side ? (
          <TabsContent value="side" forceMount className="data-[state=inactive]:hidden">
            {side}
          </TabsContent>
        ) : null}
      </Tabs>
    );
  }

  return (
    <div className="flex h-[calc(100svh-11.5rem)] min-h-[560px] gap-3">
      <ResizableSplit
        className="min-w-0 flex-1"
        label="Resize the editor and the preview"
        storageKey={`libreoutbox.split.${storageKey}`}
        start={editor}
        end={preview}
      />
      {side && sideOpen ? (
        <aside
          aria-label={sideLabel}
          className="flex w-[22rem] shrink-0 flex-col overflow-y-auto rounded-lg border bg-card p-4 2xl:w-[26rem]"
        >
          {side}
        </aside>
      ) : null}
    </div>
  );
}
