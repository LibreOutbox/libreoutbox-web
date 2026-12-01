import { BookOpen } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Wordmark } from "@/components/wordmark";
import { docsUrl, DOCS_PAGES } from "@/lib/docs";

/** `search` is the global search control, composed in by the route layout. */
export function SiteHeader({ search }: { search?: ReactNode }) {
  const docs = docsUrl(DOCS_PAGES.home);

  return (
    <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background/80 px-2 backdrop-blur md:px-4">
      <SidebarTrigger className="md:-ml-1" />
      <Separator orientation="vertical" className="mx-1 hidden h-4 md:block" />
      {/* On phones the sidebar is a drawer, so the header carries the brand. */}
      <Link href="/" className="flex min-h-10 items-center rounded-md md:hidden">
        <Wordmark size="sm" />
      </Link>
      <div className="ml-auto flex items-center gap-1">
        {search}
        {docs ? (
          <Button asChild variant="ghost" size="sm">
            <a href={docs} target="_blank" rel="noreferrer noopener">
              <BookOpen data-icon="inline-start" aria-hidden />
              <span className="max-sm:sr-only">Docs</span>
            </a>
          </Button>
        ) : null}
        <ThemeToggle />
      </div>
    </header>
  );
}
