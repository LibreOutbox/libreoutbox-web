import { zodResolver } from "@hookform/resolvers/zod";
import { screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { RESOURCE_KEY } from "@/lib/key-format";
import { resourceKeySchema } from "@/lib/resource-key";
import { renderWithProviders } from "@/testing/render";

import { NameKeyFields } from "./name-key-fields";

const schema = z.object({ name: z.string(), key: resourceKeySchema });
type Values = z.infer<typeof schema>;

function Harness({ initial, linked }: { initial: Values; linked?: boolean }) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initial });

  return (
    <form noValidate onSubmit={form.handleSubmit(() => undefined)}>
      <NameKeyFields
        form={form}
        nameField="name"
        keyField="key"
        format={RESOURCE_KEY}
        linked={linked}
      />
      <button type="submit">Save</button>
    </form>
  );
}

function renderFields(initial: Values = { name: "", key: "" }, linked?: boolean) {
  return renderWithProviders(<Harness initial={initial} linked={linked} />);
}

describe("NameKeyFields", () => {
  it("given a new resource, when typing a name, then the key follows it in the server's format", async () => {
    // GIVEN
    const { user } = renderFields();

    // WHEN
    await user.type(screen.getByLabelText("Name"), "Welcome Email!");

    // THEN
    expect(screen.getByLabelText("Key")).toHaveValue("welcome-email");
  });

  it("given a key edited by hand, when the name changes, then the key is left alone until it is cleared", async () => {
    // GIVEN
    const { user } = renderFields();
    await user.type(screen.getByLabelText("Name"), "Welcome");
    await user.type(screen.getByLabelText("Key"), " V2");

    // WHEN
    await user.type(screen.getByLabelText("Name"), " series");

    // THEN
    expect(screen.getByLabelText("Key")).toHaveValue("welcome-v2");

    // WHEN
    await user.clear(screen.getByLabelText("Key"));
    await user.type(screen.getByLabelText("Name"), "!");

    // THEN
    expect(screen.getByLabelText("Key")).toHaveValue("welcome-series");
  });

  it("given an existing resource, when renaming it, then its key is kept", async () => {
    // GIVEN
    const { user } = renderFields({ name: "Onboarding", key: "onboarding" }, false);

    // WHEN
    await user.type(screen.getByLabelText("Name"), " v2");

    // THEN
    expect(screen.getByLabelText("Key")).toHaveValue("onboarding");
  });

  it("given a name without usable characters, when submitting, then the key is reported as required", async () => {
    // GIVEN
    const { user } = renderFields();
    await user.type(screen.getByLabelText("Name"), "!!!");

    // WHEN
    await user.click(screen.getByRole("button", { name: "Save" }));

    // THEN
    expect(await screen.findByText("Key is required.")).toBeInTheDocument();
    expect(screen.getByLabelText("Key")).toHaveAttribute("aria-invalid", "true");
  });

  it("given the key field, when asking about it, then a tooltip explains the format", async () => {
    // GIVEN
    const { user } = renderFields();

    // WHEN
    await user.click(screen.getByRole("button", { name: "About keys" }));

    // THEN
    expect(await screen.findByRole("tooltip")).toHaveTextContent("lowercase letters");
  });
});
