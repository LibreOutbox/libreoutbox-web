import { zodResolver } from "@hookform/resolvers/zod";
import { screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { keyValueRowsSchema, rowsToRecord, type KeyValueRow } from "@/lib/key-value";
import { renderWithProviders } from "@/testing/render";

import { KeyValueFields } from "./key-value-fields";

const schema = z.object({ attributes: keyValueRowsSchema });

function TestForm({
  initial,
  onSubmit,
}: {
  initial: KeyValueRow[];
  onSubmit: (value: Record<string, unknown>) => void;
}) {
  const form = useForm<{ attributes: KeyValueRow[] }>({
    resolver: zodResolver(schema),
    defaultValues: { attributes: initial },
  });

  return (
    <form
      onSubmit={form.handleSubmit((values) => {
        onSubmit(rowsToRecord(values.attributes));
      })}
    >
      <KeyValueFields control={form.control} name="attributes" label="Attributes" />
      <button type="submit">Save</button>
    </form>
  );
}

describe("KeyValueFields", () => {
  it("given no rows, when adding typed attributes, then the submitted object has typed values", async () => {
    // GIVEN
    const onSubmit = vi.fn();
    const { user } = renderWithProviders(<TestForm initial={[]} onSubmit={onSubmit} />);
    expect(screen.getByText("No attributes yet.")).toBeInTheDocument();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Add attribute" }));
    await user.type(screen.getByLabelText("Key 1"), "seats");
    await user.selectOptions(screen.getByLabelText("Type 1"), "number");
    await user.type(screen.getByLabelText("Value 1"), "5");
    await user.click(screen.getByRole("button", { name: "Add attribute" }));
    await user.type(screen.getByLabelText("Key 2"), "trial");
    await user.selectOptions(screen.getByLabelText("Type 2"), "boolean");
    await user.selectOptions(screen.getByLabelText("Value 2"), "true");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // THEN
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ seats: 5, trial: true });
    });
  });

  it("given duplicate keys and a bad number, when submitting, then errors are shown next to the fields", async () => {
    // GIVEN
    const onSubmit = vi.fn();
    const initial: KeyValueRow[] = [
      { key: "plan", type: "string", value: "pro" },
      { key: "plan", type: "number", value: "abc" },
    ];
    const { user } = renderWithProviders(<TestForm initial={initial} onSubmit={onSubmit} />);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Save" }));

    // THEN
    expect(await screen.findByText("Keys must be unique.")).toBeInTheDocument();
    expect(screen.getByText("Enter a number.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("given a row, when removing it and choosing null, then the value input is disabled", async () => {
    // GIVEN
    const onSubmit = vi.fn();
    const initial: KeyValueRow[] = [
      { key: "a", type: "string", value: "1" },
      { key: "b", type: "string", value: "2" },
    ];
    const { user } = renderWithProviders(<TestForm initial={initial} onSubmit={onSubmit} />);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Remove attribute 1" }));
    await user.selectOptions(screen.getByLabelText("Type 1"), "null");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // THEN
    expect(screen.getByLabelText("Value 1")).toBeDisabled();
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ b: null });
    });
  });
});
