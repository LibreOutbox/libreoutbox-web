import { useState } from "react";

import { keyFromName, sanitizeKey, type KeyFormat } from "@/lib/key-format";

export type DerivedKey = {
  /** Whether the key still follows the name. */
  linked: boolean;
  /** The key for a new name while linked, otherwise `null` (leave the key alone). */
  keyForName: (name: string) => string | null;
  /** Cleans typed key text; editing unlinks the key, clearing it links it again. */
  keyInput: (value: string) => string;
};

/**
 * Keeps a machine key in sync with a human-readable name until the user edits the key. New
 * resources start linked; existing ones pass `initiallyLinked: false` so renaming keeps their key.
 */
export function useDerivedKey(format: KeyFormat, initiallyLinked = true): DerivedKey {
  const [linked, setLinked] = useState(initiallyLinked);

  return {
    linked,
    keyForName: (name) => (linked ? keyFromName(name, format) : null),
    keyInput: (value) => {
      const key = sanitizeKey(value, format);
      setLinked(key === "");

      return key;
    },
  };
}
