import type { ReactNode } from "react";

type ConsentSectionProps = {
  /** Prefix of the heading and error ids (`<id>-title`, `<id>-error`). */
  id: string;
  title: string;
  /** Shown at the end of the heading row, for example a selected count or a mode switch. */
  action?: ReactNode;
  /** The field's validation error, linked to the section for screen readers. */
  error?: string;
  children: ReactNode;
};

/** One titled part of the consent form (workspaces, permissions) with its inline error. */
export function ConsentSection({ id, title, action, error, children }: ConsentSectionProps) {
  const errorId = `${id}-error`;

  return (
    <section
      aria-labelledby={`${id}-title`}
      aria-describedby={error ? errorId : undefined}
      className="flex flex-col gap-2"
    >
      <div className="flex min-h-8 items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-sm font-medium">
          {title}
        </h2>
        {action}
      </div>
      {children}
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
