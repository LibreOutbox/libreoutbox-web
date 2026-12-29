/** Data paths a predicate can read, grouped for the path picker. */
export type PathRoot = {
  id: string;
  label: string;
  /** Fixed path, or a prefix that needs a key (`contact.attributes.` + `plan`). */
  path: string;
  needsKey: boolean;
  scope: "contact" | "event" | "run";
  /** The path always holds true or false; text such as "true" would never match it. */
  isBoolean?: boolean;
};

export const PATH_ROOTS: readonly PathRoot[] = [
  {
    id: "contact.email",
    label: "Contact email",
    path: "contact.email",
    needsKey: false,
    scope: "contact",
  },
  {
    id: "contact.subscribed",
    label: "Contact subscribed",
    path: "contact.subscribed",
    needsKey: false,
    scope: "contact",
    isBoolean: true,
  },
  {
    id: "contact.attributes",
    label: "Contact attribute",
    path: "contact.attributes.",
    needsKey: true,
    scope: "contact",
  },
  { id: "event.name", label: "Event name", path: "event.name", needsKey: false, scope: "event" },
  { id: "event.data", label: "Event data", path: "event.data.", needsKey: true, scope: "event" },
  { id: "run.data", label: "Run data", path: "run.data.", needsKey: true, scope: "run" },
];

export type PathScope = PathRoot["scope"];

export function rootsForScopes(scopes: readonly PathScope[]): PathRoot[] {
  return PATH_ROOTS.filter((root) => scopes.includes(root.scope));
}

const KEY_PATTERN = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/;

/** Splits `contact.attributes.plan` into its root and key (`plan`). */
export function splitPath(path: string): { root: PathRoot | null; key: string } {
  const exact = PATH_ROOTS.find((root) => !root.needsKey && root.path === path);

  if (exact) {
    return { root: exact, key: "" };
  }

  const prefixed = PATH_ROOTS.find((root) => root.needsKey && path.startsWith(root.path));

  return prefixed
    ? { root: prefixed, key: path.slice(prefixed.path.length) }
    : { root: null, key: path };
}

export function joinPath(root: PathRoot, key: string): string {
  return root.needsKey ? `${root.path}${key.trim()}` : root.path;
}

/** Returns an error message, or null when the path is valid for the allowed scopes. */
export function validatePath(path: string, scopes: readonly PathScope[]): string | null {
  const { root, key } = splitPath(path);

  if (!path.trim()) {
    return "Choose a field.";
  }

  if (!root) {
    return "Unknown field.";
  }

  if (!scopes.includes(root.scope)) {
    return `${root.label} is not available here.`;
  }

  if (root.needsKey && !KEY_PATTERN.test(key)) {
    return "Enter a key using letters, digits, dashes, underscores and dots.";
  }

  return null;
}
