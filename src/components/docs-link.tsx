import type { ComponentProps } from "react";

import { docsUrl } from "@/lib/docs";

type DocsLinkProps = Omit<ComponentProps<"a">, "href" | "target" | "rel"> & {
  /** A page of the documentation site (see `DOCS_PAGES`). */
  page: string;
};

/**
 * A link into the documentation that opens in a new tab. Renders nothing when no documentation URL
 * is configured (`LIBREOUTBOX_DOCS_URL`).
 */
export function DocsLink({ page, children, ...props }: DocsLinkProps) {
  const href = docsUrl(page);

  if (!href) {
    return null;
  }

  return (
    <a href={href} target="_blank" rel="noreferrer noopener" {...props}>
      {children}
    </a>
  );
}
