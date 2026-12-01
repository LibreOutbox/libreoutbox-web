import { buildPreviewDocument } from "@/lib/email-preview";
import { cn } from "@/lib/utils";

type EmailPreviewFrameProps = {
  html: string;
  title?: string;
  className?: string;
  /** Classes of the surrounding box, for example to let it fill a flex column. */
  containerClassName?: string;
  /** Viewport width in CSS pixels (for example 375 for a phone); full width when omitted. */
  width?: number;
  /** Renders on a dark background with a dark colour scheme, to check dark-mode mail clients. */
  dark?: boolean;
};

/**
 * The only place where untrusted HTML is rendered: inside a fully sandboxed iframe
 * (`sandbox=""`: no scripts, no same-origin access, no forms, no popups, no top navigation), set
 * via `srcdoc`. Links are made inert before rendering ({@link buildPreviewDocument}); show links
 * outside the frame instead.
 */
export function EmailPreviewFrame({
  html,
  title = "Email preview",
  className,
  containerClassName,
  width,
  dark = false,
}: EmailPreviewFrameProps) {
  return (
    <div
      className={cn(
        "flex justify-center overflow-x-auto rounded-md border bg-muted/40 p-2",
        containerClassName,
      )}
    >
      <iframe
        title={title}
        sandbox=""
        referrerPolicy="no-referrer"
        srcDoc={buildPreviewDocument(html, { dark })}
        style={{
          ...(width ? { width: `${String(width)}px` } : {}),
          ...(dark ? { colorScheme: "dark" } : {}),
        }}
        className={cn(
          "h-[560px] w-full max-w-full rounded shadow-sm",
          dark ? "bg-neutral-900" : "bg-white",
          className,
        )}
      />
    </div>
  );
}
