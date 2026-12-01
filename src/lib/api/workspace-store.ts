/**
 * The workspace the user is working in. The API client sends it as `X-Workspace-Id`; SWR keys include
 * it so switching workspace never shows another tenant's cached data. Persisted per browser so a
 * reload keeps the selection; the session layer validates it against the user's memberships.
 */
const STORAGE_KEY = "libreoutbox.workspaceId";

type Listener = () => void;

let currentWorkspaceId: string | null = null;
let hydrated = false;
const listeners = new Set<Listener>();

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(value: string | null) {
  try {
    if (value) {
      window.localStorage.setItem(STORAGE_KEY, value);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode, disabled cookies); the in-memory value still works.
  }
}

function hydrate() {
  if (hydrated || typeof window === "undefined") {
    return;
  }

  hydrated = true;
  currentWorkspaceId = readStorage();
}

export function getWorkspaceId(): string | null {
  hydrate();

  return currentWorkspaceId;
}

export function setWorkspaceId(workspaceId: string | null) {
  hydrate();

  if (workspaceId === currentWorkspaceId) {
    return;
  }

  currentWorkspaceId = workspaceId;
  writeStorage(workspaceId);
  listeners.forEach((listener) => {
    listener();
  });
}

export function subscribeWorkspaceId(listener: Listener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Test helper: reset the in-memory state so each test starts clean. */
export function resetWorkspaceStoreForTests() {
  currentWorkspaceId = null;
  hydrated = false;
  listeners.clear();
}
