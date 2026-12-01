import { render, screen } from "@testing-library/react";

import { Logo } from "./logo";
import { Wordmark } from "./wordmark";

describe("Wordmark", () => {
  it("given the default variant, when rendered, then the name is visible text and the mascot is decorative", () => {
    // WHEN
    const { container } = render(<Wordmark />);

    // THEN
    expect(screen.getByText("LibreOutbox")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    const mascot = container.querySelector("img");
    expect(mascot).toHaveAttribute("alt", "");
    expect(mascot?.getAttribute("src")).toContain("icon.svg");
  });

  it("given the mark-only variant, when rendered, then only the mascot is shown and it is named LibreOutbox", () => {
    // WHEN
    render(<Wordmark markOnly />);

    // THEN
    expect(screen.getByRole("img", { name: "LibreOutbox" })).toBeInTheDocument();
    expect(screen.queryByText("LibreOutbox")).not.toBeInTheDocument();
  });

  it.each([
    ["sm", 24],
    ["md", 28],
    ["lg", 36],
  ] as const)("given size %s, when rendered, then the mascot is %ipx", (size, pixels) => {
    // WHEN
    render(<Wordmark size={size} markOnly />);

    // THEN
    const mascot = screen.getByRole("img", { name: "LibreOutbox" });
    expect(mascot).toHaveAttribute("width", String(pixels));
    expect(mascot).toHaveAttribute("height", String(pixels));
  });
});

describe("Logo", () => {
  it("given a custom accessible name and size, when rendered, then the mascot uses them", () => {
    // WHEN
    render(<Logo size="xl" alt="LibreOutbox home" />);

    // THEN
    const mascot = screen.getByRole("img", { name: "LibreOutbox home" });
    expect(mascot).toHaveAttribute("width", "48");
  });
});
