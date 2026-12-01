"use client";

import { ExternalLink, TriangleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import type { MessagePreviewLink } from "../api/messages";

type OpenLinkDialogProps = {
  /** The link to confirm; null keeps the dialog closed. */
  link: MessagePreviewLink | null;
  onClose: () => void;
};

/**
 * Confirms opening a link of a sent email. The link opens in a new tab without an opener or a
 * referrer, so the destination learns nothing about the dashboard.
 */
export function OpenLinkDialog({ link, onClose }: OpenLinkDialogProps) {
  return (
    <AlertDialog
      open={link !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Open this link?</AlertDialogTitle>
          <AlertDialogDescription className="break-all">
            You are leaving LibreOutbox to open {link?.url}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {link?.possiblyOneTime ? (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden />
            <AlertTitle>Possibly a one-time link</AlertTitle>
            <AlertDescription>
              This looks like a one-time link (e.g. password reset or sign-in). Opening it may use
              it up for the real recipient.
            </AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          {link ? (
            <Button asChild variant={link.possiblyOneTime ? "destructive" : "default"}>
              <a href={link.url} target="_blank" rel="noopener noreferrer" onClick={onClose}>
                Open link
                <ExternalLink data-icon="inline-end" aria-hidden />
              </a>
            </Button>
          ) : null}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
