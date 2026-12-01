"use client";

import Link from "next/link";

import { Wordmark } from "@/components/wordmark";
import { useSidebar } from "@/components/ui/sidebar";

/**
 * The wordmark at the top of the sidebar, linking to the dashboard home. The icon-only (collapsed)
 * sidebar shows just the mascot, centred over the workspace avatar below it.
 */
export function SidebarBrand() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  return (
    <Link
      href="/"
      className="flex h-9 items-center rounded-md px-2 ring-sidebar-ring outline-hidden transition-[padding] group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 focus-visible:ring-2"
      onClick={() => {
        if (isMobile) {
          setOpenMobile(false);
        }
      }}
    >
      <Wordmark size="sm" markOnly={collapsed} />
    </Link>
  );
}
