import type { ReactNode } from "react";

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Rendered next to the title (for example an InfoTip explaining the concept). */
  info?: ReactNode;
  /** Primary actions, right-aligned on wide screens. */
  actions?: ReactNode;
  /** Small element above the title (breadcrumb, back link). */
  eyebrow?: ReactNode;
};

export function PageHeader({ title, description, info, actions, eyebrow }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        {eyebrow ? <div className="text-sm text-muted-foreground">{eyebrow}</div> : null}
        <div className="flex min-w-0 items-center gap-1.5">
          <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
          {info}
        </div>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
