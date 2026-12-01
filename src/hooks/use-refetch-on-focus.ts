import { useEffect, useRef } from "react";

/**
 * Calls `refresh` when the user returns to this tab (window focus or the page becoming visible),
 * for example after creating a template in another tab. The app disables SWR's global
 * revalidate-on-focus, so pickers that may change opt in with this hook.
 */
export function useRefetchOnFocus(refresh: () => unknown, enabled = true) {
  const latest = useRef(refresh);

  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const onReturn = () => {
      if (document.visibilityState === "visible") {
        void latest.current();
      }
    };
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);

    return () => {
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [enabled]);
}
