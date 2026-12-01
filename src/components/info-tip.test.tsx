import { screen } from "@testing-library/react";

import { GLOSSARY } from "@/lib/glossary";
import { renderWithProviders } from "@/testing/render";
import { stubPhoneViewport } from "@/testing/viewport";

import { InfoTip } from "./info-tip";

describe("InfoTip", () => {
  it("given a mouse, when the trigger is clicked, then the glossary text is shown as a tooltip", async () => {
    // GIVEN
    const { user } = renderWithProviders(<InfoTip term="audience" label="About audiences" />);

    // WHEN
    await user.click(screen.getByRole("button", { name: "About audiences" }));

    // THEN
    expect(await screen.findByRole("tooltip")).toHaveTextContent(GLOSSARY.audience);
  });

  it("given a touch screen, when the trigger is tapped twice, then a popover opens and closes again", async () => {
    // GIVEN
    stubPhoneViewport();
    const { user } = renderWithProviders(
      <InfoTip label="About keys">Keys identify a resource in the API.</InfoTip>,
    );
    const trigger = screen.getByRole("button", { name: "About keys" });

    // WHEN
    await user.click(trigger);

    // THEN
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Keys identify a resource in the API.",
    );
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    // WHEN
    await user.click(trigger);

    // THEN
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
