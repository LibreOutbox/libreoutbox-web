import type { EditorView } from "@codemirror/view";
import { act, render, screen } from "@testing-library/react";

import { CodeEditorView } from "./code-editor-view";

function typeAtCursor(view: EditorView, text: string) {
  const position = view.state.selection.main.head;

  view.dispatch({
    changes: { from: position, insert: text },
    selection: { anchor: position + text.length },
    userEvent: "input.type",
  });
}

function renderEditor(value: string, onChange = vi.fn()) {
  let view: EditorView | null = null;
  const utils = render(
    <CodeEditorView
      value={value}
      onChange={onChange}
      language="json"
      label="Data JSON"
      onReady={(created) => {
        view = created;
      }}
    />,
  );

  return {
    ...utils,
    onChange,
    view: () => {
      if (!view) {
        throw new Error("editor not ready");
      }

      return view;
    },
  };
}

describe("CodeEditorView", () => {
  it("given fast typing, when React re-renders with a stale value, then the text and the cursor are kept", () => {
    // GIVEN
    const { view, rerender, onChange } = renderEditor("{}");
    act(() => {
      view().dispatch({ selection: { anchor: 1 } });
    });
    act(() => {
      typeAtCursor(view(), '"a"');
      typeAtCursor(view(), ": 1");
    });

    // WHEN
    rerender(
      <CodeEditorView value='{"a"}' onChange={onChange} language="json" label="Data JSON" />,
    );
    rerender(
      <CodeEditorView value='{"a": 1}' onChange={onChange} language="json" label="Data JSON" />,
    );

    // THEN
    expect(view().state.doc.toString()).toBe('{"a": 1}');
    expect(view().state.selection.main.head).toBe(7);
    expect(onChange).toHaveBeenLastCalledWith('{"a": 1}');
  });

  it("given an external value, when the prop changes, then only the changed part is replaced", () => {
    // GIVEN
    const { view, rerender, onChange } = renderEditor("hello world");
    act(() => {
      view().dispatch({ selection: { anchor: 2 } });
    });

    // WHEN
    rerender(
      <CodeEditorView
        value="hello brave world"
        onChange={onChange}
        language="json"
        label="Data JSON"
      />,
    );

    // THEN
    expect(view().state.doc.toString()).toBe("hello brave world");
    expect(view().state.selection.main.head).toBe(2);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("given server diagnostics, when they are passed, then they are shown as lint markers", () => {
    // GIVEN
    const onChange = vi.fn();
    const { container, rerender } = renderEditor("line one\nline two", onChange);

    // WHEN
    rerender(
      <CodeEditorView
        value={"line one\nline two"}
        onChange={onChange}
        language="text"
        label="Data JSON"
        invalid
        diagnostics={[{ line: 2, column: 6, message: "Unknown helper" }]}
      />,
    );

    // THEN
    expect(container.querySelector(".cm-lintRange-error")).not.toBeNull();
    expect(screen.getByRole("textbox", { name: "Data JSON" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
