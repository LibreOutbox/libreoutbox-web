"use client";

import { History } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";

import { useSequenceVersions } from "../api/sequences";

export function SequenceVersionsSheet({
  sequenceId,
  publishedVersion,
}: {
  sequenceId: string;
  publishedVersion: number | null | undefined;
}) {
  const [open, setOpen] = useState(false);
  const { data } = useSequenceVersions(sequenceId, open);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm">
          <History data-icon="inline-start" aria-hidden />
          Versions
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Published versions</SheetTitle>
          <SheetDescription>Running contacts stay on their version.</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          {!data ? (
            <Skeleton className="h-24" />
          ) : data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Not published yet.</p>
          ) : (
            <ol className="divide-y rounded-md border">
              {data.items.map((version) => (
                <li key={version.version} className="flex justify-between p-3 text-sm">
                  <span className="font-medium">
                    v{version.version}
                    {version.version === publishedVersion ? (
                      <span className="ml-2 text-xs text-success">live</span>
                    ) : null}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(version.createdAt)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
