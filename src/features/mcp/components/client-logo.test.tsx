import { fireEvent, render } from "@testing-library/react";

import { ClientLogo } from "./client-logo";

describe("ClientLogo", () => {
  it("given a logo URL, when it loads, then a plain image without referrer is shown", () => {
    // WHEN
    const { container } = render(<ClientLogo logoUri="https://claude.ai/logo.png" />);

    // THEN
    const image = container.querySelector("img");
    expect(image).toHaveAttribute("src", "https://claude.ai/logo.png");
    expect(image).toHaveAttribute("referrerpolicy", "no-referrer");
  });

  it("given a well-known app's client ID, when rendering, then its bundled mark replaces any logo URL", () => {
    // WHEN
    const { container } = render(
      <ClientLogo
        clientId="https://claude.ai/oauth/mcp-oauth-client-metadata"
        logoUri="https://claude.ai/logo.png"
      />,
    );

    // THEN
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg path")).not.toBeNull();
  });

  it.each([
    ["a broken logo", "https://claude.ai/broken.png"],
    ["no logo", null],
  ])("given %s, when rendering, then the generic icon is shown", (_case, logoUri) => {
    // GIVEN
    const { container } = render(<ClientLogo logoUri={logoUri} />);
    const image = container.querySelector("img");

    // WHEN
    if (image) {
      fireEvent.error(image);
    }

    // THEN
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
