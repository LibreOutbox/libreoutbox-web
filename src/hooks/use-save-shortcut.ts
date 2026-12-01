"use client";

import { useEffect, useRef } from "react";

/** Calls `onSave` on Cmd+S (macOS) or Ctrl+S, instead of the browser's "save page". */
export function useSaveShortcut(onSave: () => void) {
  const latest = useRef(onSave);

  useEffect(() => {
    latest.current = onSave;
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        latest.current();
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}
