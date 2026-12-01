import { useSyncExternalStore } from "react";

/**
 * Minimal `next/navigation` replacement for component tests, backed by `window.history` so
 * `useSearchParams` and `usePathname` reflect navigation done by the component under test.
 */
const listeners = new Set<() => void>();
let params: Record<string, string> = {};

function notify() {
  listeners.forEach((listener) => {
    listener();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export const routerMock = {
  push: vi.fn((href: string) => {
    window.history.pushState({}, "", href);
    notify();
  }),
  replace: vi.fn((href: string) => {
    window.history.replaceState({}, "", href);
    notify();
  }),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

/** Sets the current URL (and optional route params) before rendering. */
export function setTestLocation(href: string, routeParams: Record<string, string> = {}) {
  window.history.replaceState({}, "", href);
  params = routeParams;
  notify();
}

export function resetNavigationMock() {
  params = {};
  window.history.replaceState({}, "", "/");
  Object.values(routerMock).forEach((fn) => fn.mockClear());
}

export function useRouter() {
  return routerMock;
}

export function usePathname() {
  return useSyncExternalStore(subscribe, () => window.location.pathname);
}

let cachedSearch = "";
let cachedParams = new URLSearchParams();

function getSearchParams() {
  if (window.location.search !== cachedSearch) {
    cachedSearch = window.location.search;
    cachedParams = new URLSearchParams(cachedSearch);
  }

  return cachedParams;
}

export function useSearchParams() {
  return useSyncExternalStore(subscribe, getSearchParams);
}

export function useParams() {
  return params;
}

export function redirect(href: string): never {
  throw new Error(`redirect(${href})`);
}

export function notFound(): never {
  throw new Error("notFound()");
}
