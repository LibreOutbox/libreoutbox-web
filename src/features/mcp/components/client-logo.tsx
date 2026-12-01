"use client";

import { Bot } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { knownClient } from "../lib/known-clients";
import { KnownClientMark } from "./known-client-mark";

type ClientLogoProps = {
  /** The app's client ID (its metadata document URL), used to recognise well-known apps. */
  clientId?: string | null;
  /** The logo URL from the app's metadata document (unverified HTTPS URL, only ever an image). */
  logoUri?: string | null;
  size?: "sm" | "lg";
  className?: string;
};

/**
 * An MCP app's logo: the bundled mark of a well-known app (recognised by its client ID, since some,
 * such as Claude, publish no logo), else the app's own logo, else a generic icon. The app's logo URL
 * is chosen by the app, so it is rendered only as a plain image without a referrer.
 */
export function ClientLogo({ clientId, logoUri, size = "sm", className }: ClientLogoProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const known = knownClient(clientId);
  const showImage = !known && Boolean(logoUri) && failed !== logoUri;

  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden border bg-background text-muted-foreground",
        size === "lg" ? "size-12 rounded-xl" : "size-8 rounded-md",
        className,
      )}
    >
      {known ? (
        <KnownClientMark
          client={known}
          className={cn("text-foreground", size === "lg" ? "size-7" : "size-5")}
        />
      ) : showImage && logoUri ? (
        // A plain image: the host is unknown ahead of time, so next/image cannot optimize it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUri}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className={cn("object-contain", size === "lg" ? "size-9" : "size-6")}
          onError={() => {
            setFailed(logoUri);
          }}
        />
      ) : (
        <Bot className={size === "lg" ? "size-6" : "size-4"} />
      )}
    </span>
  );
}
