"use client";

import { Braces, ListTree } from "lucide-react";
import { useState } from "react";

import { CodeEditor } from "@/components/code-editor";
import { Button } from "@/components/ui/button";
import { rootsForScopes, type PathScope } from "@/lib/predicates/paths";
import { predicateToTree, treeToPredicate, UnsupportedPredicateError } from "@/lib/predicates/tree";
import type { GroupNode, Predicate } from "@/lib/predicates/types";
import { validatePredicateTree, type PredicateIssue } from "@/lib/predicates/validation";

import { PredicateGroupEditor } from "./predicate-group-editor";

type PredicateEditorProps = {
  /** Initial predicate. The editor keeps its own state; re-mount it (change `key`) to reset. */
  defaultValue: Predicate | null | undefined;
  scopes: readonly PathScope[];
  /** Called with the predicate JSON and whether it is valid (`null` predicate when the JSON is unparseable). */
  onChange: (predicate: Predicate | null, valid: boolean) => void;
};

type EditorState =
  | { mode: "visual"; tree: GroupNode; issues: PredicateIssue[] }
  | { mode: "json"; text: string; error: string | null };

function initialState(
  predicate: Predicate | null | undefined,
  scopes: readonly PathScope[],
): EditorState {
  try {
    const tree = predicateToTree(predicate);

    return { mode: "visual", tree, issues: validatePredicateTree(tree, scopes) };
  } catch (error) {
    return {
      mode: "json",
      text: JSON.stringify(predicate ?? {}, null, 2),
      error: error instanceof UnsupportedPredicateError ? error.message : null,
    };
  }
}

function parseJson(text: string): { ok: true; value: Predicate } | { ok: false; error: string } {
  try {
    const value = JSON.parse(text) as unknown;

    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return { ok: false, error: "The predicate must be a JSON object." };
    }

    return { ok: true, value: value as Predicate };
  } catch {
    return { ok: false, error: "Invalid JSON." };
  }
}

/**
 * Visual all/any predicate builder with a JSON fallback. Used by audiences (contact fields only)
 * and sequences: CONDITION steps (contact, event and run data) and event triggers (contact and event).
 */
export function PredicateEditor({ defaultValue, scopes, onChange }: PredicateEditorProps) {
  const roots = rootsForScopes(scopes);
  const [state, setState] = useState<EditorState>(() => initialState(defaultValue, scopes));

  function updateTree(tree: GroupNode) {
    const issues = validatePredicateTree(tree, scopes);
    setState({ mode: "visual", tree, issues });
    onChange(treeToPredicate(tree), issues.length === 0);
  }

  function updateJson(text: string) {
    const parsed = parseJson(text);
    setState({ mode: "json", text, error: parsed.ok ? null : parsed.error });
    onChange(parsed.ok ? parsed.value : null, parsed.ok);
  }

  function switchToJson() {
    if (state.mode === "visual") {
      setState({
        mode: "json",
        text: JSON.stringify(treeToPredicate(state.tree), null, 2),
        error: null,
      });
    }
  }

  function switchToVisual() {
    if (state.mode !== "json") {
      return;
    }

    const parsed = parseJson(state.text);

    if (!parsed.ok) {
      setState({ ...state, error: parsed.error });

      return;
    }

    try {
      updateTree(predicateToTree(parsed.value));
    } catch (error) {
      setState({
        ...state,
        error: error instanceof Error ? error.message : "Unsupported predicate.",
      });
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        {state.mode === "visual" ? (
          <Button type="button" variant="ghost" size="xs" onClick={switchToJson}>
            <Braces data-icon="inline-start" aria-hidden />
            Edit as JSON
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="xs" onClick={switchToVisual}>
            <ListTree data-icon="inline-start" aria-hidden />
            Visual editor
          </Button>
        )}
      </div>
      {state.mode === "visual" ? (
        <PredicateGroupEditor
          group={state.tree}
          roots={roots}
          issues={state.issues}
          depth={0}
          onChange={updateTree}
        />
      ) : (
        <div className="space-y-1">
          <CodeEditor
            language="json"
            label="Predicate JSON"
            value={state.text}
            onChange={updateJson}
            height="200px"
            invalid={Boolean(state.error)}
          />
          {state.error ? <p className="text-xs text-destructive">{state.error}</p> : null}
        </div>
      )}
    </div>
  );
}
