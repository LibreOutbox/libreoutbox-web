import { screen, within } from "@testing-library/react";

import type { Predicate } from "@/lib/predicates/types";
import { renderWithProviders } from "@/testing/render";

import { PredicateEditor } from "./predicate-editor";

function lastCall(onChange: ReturnType<typeof vi.fn>) {
  return onChange.mock.calls.at(-1) as [Predicate | null, boolean] | undefined;
}

describe("PredicateEditor", () => {
  it("given an empty predicate, when adding a condition and filling it, then valid JSON is emitted", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <PredicateEditor defaultValue={{}} scopes={["contact"]} onChange={onChange} />,
    );
    expect(screen.getByText("No conditions: matches every contact.")).toBeInTheDocument();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Add condition" }));
    await user.selectOptions(screen.getByLabelText("Field"), "contact.attributes");
    await user.type(screen.getByLabelText("Key"), "plan");
    await user.type(screen.getByLabelText("Value"), "pro");

    // THEN
    expect(lastCall(onChange)).toEqual([
      { path: "contact.attributes.plan", op: "eq", value: "pro" },
      true,
    ]);
  });

  it("given the subscribed field, when choosing it and then another field, then the value is a boolean only for it", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <PredicateEditor defaultValue={{}} scopes={["contact"]} onChange={onChange} />,
    );
    await user.click(screen.getByRole("button", { name: "Add condition" }));

    // WHEN
    await user.selectOptions(screen.getByLabelText("Field"), "contact.subscribed");
    const subscribed = lastCall(onChange);
    await user.selectOptions(screen.getByLabelText("Field"), "contact.email");

    // THEN
    expect(subscribed).toEqual([{ path: "contact.subscribed", op: "eq", value: true }, true]);
    expect(lastCall(onChange)).toEqual([{ path: "contact.email", op: "eq", value: "" }, true]);
  });

  it("given an incomplete condition, when editing, then the issue is shown and reported as invalid", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <PredicateEditor defaultValue={{}} scopes={["contact"]} onChange={onChange} />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Add condition" }));
    await user.selectOptions(screen.getByLabelText("Field"), "contact.attributes");

    // THEN
    expect(screen.getByText(/Enter a key using letters/)).toBeInTheDocument();
    expect(lastCall(onChange)?.[1]).toBe(false);
  });

  it("given an existing any group, when changing operator, value type, combinator and negation, then the JSON follows", async () => {
    // GIVEN
    const onChange = vi.fn();
    const predicate: Predicate = {
      any: [
        { path: "contact.email", op: "contains", value: "@example.com" },
        { path: "contact.attributes.age", op: "gt", value: 18 },
      ],
    };
    const { user } = renderWithProviders(
      <PredicateEditor defaultValue={predicate} scopes={["contact"]} onChange={onChange} />,
    );
    const conditions = screen.getAllByRole("group", { name: "Condition" });

    // WHEN
    await user.selectOptions(within(conditions[0]!).getByLabelText("Operator"), "exists");
    await user.selectOptions(within(conditions[1]!).getByLabelText("Value type"), "number");
    await user.selectOptions(screen.getByLabelText("Combinator"), "all");
    await user.click(screen.getByRole("switch", { name: "Negate group" }));

    // THEN
    expect(lastCall(onChange)).toEqual([
      {
        not: {
          all: [
            { path: "contact.email", op: "exists" },
            { path: "contact.attributes.age", op: "gt", value: 18 },
          ],
        },
      },
      true,
    ]);
  });

  it("given a nested group, when adding and removing, then the structure updates", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <PredicateEditor
        defaultValue={{ path: "contact.subscribed", op: "eq", value: true }}
        scopes={["contact"]}
        onChange={onChange}
      />,
    );

    // WHEN
    await user.click(screen.getAllByRole("button", { name: "Add group" })[0]!);
    const group = screen.getByRole("group", { name: "Condition group" });
    await user.type(within(group).getByLabelText("Value"), "x");
    await user.click(within(group).getByRole("button", { name: "Remove group" }));

    // THEN
    expect(screen.queryByRole("group", { name: "Condition group" })).not.toBeInTheDocument();
    expect(lastCall(onChange)).toEqual([
      { path: "contact.subscribed", op: "eq", value: true },
      true,
    ]);
  });

  it("given a boolean condition, when choosing the value, then a select is used", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <PredicateEditor
        defaultValue={{ path: "contact.subscribed", op: "eq", value: true }}
        scopes={["contact"]}
        onChange={onChange}
      />,
    );

    // WHEN
    await user.selectOptions(screen.getByLabelText("Value"), "false");

    // THEN
    expect(lastCall(onChange)).toEqual([
      { path: "contact.subscribed", op: "eq", value: false },
      true,
    ]);
  });

  it("given a path comparison in a sequence, when switching value to another field, then a path reference is emitted", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <PredicateEditor
        defaultValue={{ path: "event.data.total", op: "gt", value: 1 }}
        scopes={["contact", "event", "run"]}
        onChange={onChange}
      />,
    );

    // WHEN
    await user.selectOptions(screen.getByLabelText("Value type"), "path");
    await user.type(screen.getByLabelText("Value"), "run.data.limit");

    // THEN
    expect(lastCall(onChange)).toEqual([
      { path: "event.data.total", op: "gt", value: { path: "run.data.limit" } },
      true,
    ]);
  });

  it("given a condition, when removing it, then the predicate matches everyone again", async () => {
    // GIVEN
    const onChange = vi.fn();
    const { user } = renderWithProviders(
      <PredicateEditor
        defaultValue={{ path: "contact.email", op: "exists" }}
        scopes={["contact"]}
        onChange={onChange}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Remove condition" }));

    // THEN
    expect(lastCall(onChange)).toEqual([{}, true]);
  });

  it("given an unsupported predicate, when the editor opens, then it falls back to JSON with an explanation", () => {
    // WHEN
    renderWithProviders(
      <PredicateEditor
        defaultValue={{ xor: [] } as unknown as Predicate}
        scopes={["contact"]}
        onChange={vi.fn()}
      />,
    );

    // THEN
    expect(screen.getByText("Unsupported predicate keys: xor.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Visual editor" })).toBeInTheDocument();
  });

  it("given the visual editor, when switching to JSON and back, then the predicate is preserved", async () => {
    // GIVEN
    const { user } = renderWithProviders(
      <PredicateEditor
        defaultValue={{ path: "contact.email", op: "exists" }}
        scopes={["contact"]}
        onChange={vi.fn()}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Edit as JSON" }));
    await user.click(screen.getByRole("button", { name: "Visual editor" }));

    // THEN
    expect(screen.getByLabelText("Operator")).toHaveValue("exists");
  });
});
