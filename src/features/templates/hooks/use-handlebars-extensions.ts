"use client";

import type { Extension } from "@codemirror/state";
import { useEffect, useRef, useState } from "react";

import type { HandlebarsHints } from "../lib/handlebars-extensions";

/**
 * Handlebars highlighting and `{{ }}` completion for the code editors. The extensions are loaded
 * with CodeMirror's own chunk (never in the page bundle) and created once; `hints` is read on
 * every completion request, so it may change on every render.
 */
export function useHandlebarsExtensions(hints: HandlebarsHints): readonly Extension[] {
  const [extensions, setExtensions] = useState<readonly Extension[]>([]);
  const latest = useRef(hints);

  useEffect(() => {
    latest.current = hints;
  });

  useEffect(() => {
    let active = true;

    void import("../lib/handlebars-extensions").then((module) => {
      if (active) {
        setExtensions(module.handlebarsExtensions(() => latest.current));
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return extensions;
}
