"use client";

import { useEffect, useRef } from "react";

import { useSidebar } from "@/components/ui/sidebar";

/**
 * Gives full-width editors room: collapses the app sidebar on desktop while mounted and reopens it
 * when leaving, if it was open. The sidebar toggle in the header still opens it at any time.
 */
export function CollapseAppSidebar() {
  const { open, setOpen, isMobile } = useSidebar();
  // The state on mount decides; `setOpen` with a plain boolean does not depend on later renders.
  const initial = useRef({ open, isMobile, setOpen });

  useEffect(() => {
    const state = initial.current;
    const collapse = state.open && !state.isMobile;

    if (collapse) {
      state.setOpen(false);
    }

    return () => {
      if (collapse) {
        state.setOpen(true);
      }
    };
  }, []);

  return null;
}
