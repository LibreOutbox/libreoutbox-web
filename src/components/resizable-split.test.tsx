import { fireEvent, screen } from "@testing-library/react";

import { renderWithProviders } from "@/testing/render";

import { ResizableSplit } from "./resizable-split";

function renderSplit() {
  return renderWithProviders(
    <ResizableSplit
      label="Resize panes"
      storageKey="test.split"
      start={<p>Left</p>}
      end={<p>Right</p>}
    />,
  );
}

describe("ResizableSplit", () => {
  it("given the separator, when using the arrow keys, then the split moves and is remembered", async () => {
    // GIVEN
    const { user } = renderSplit();
    const separator = screen.getByRole("separator", { name: "Resize panes" });

    // WHEN
    separator.focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");

    // THEN
    expect(separator).toHaveAttribute("aria-valuenow", "60");
    expect(window.localStorage.getItem("test.split")).toBe("0.600");
  });

  it("given a remembered split, when rendered, then it is restored and a double click resets it", () => {
    // GIVEN
    window.localStorage.setItem("test.split", "0.3");
    renderSplit();
    const separator = screen.getByRole("separator", { name: "Resize panes" });

    // WHEN
    const restored = separator.getAttribute("aria-valuenow");
    fireEvent.doubleClick(separator);

    // THEN
    expect(restored).toBe("30");
    expect(separator).toHaveAttribute("aria-valuenow", "50");
  });

  it("given a drag, when the pointer moves, then the split follows it", () => {
    // GIVEN
    renderSplit();
    const separator = screen.getByRole("separator", { name: "Resize panes" });
    const container = separator.parentElement;
    vi.spyOn(container as HTMLElement, "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 1000,
    } as DOMRect);

    // WHEN
    fireEvent.pointerDown(separator, { pointerId: 1 });
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 700 });
    fireEvent.pointerUp(separator, { pointerId: 1 });

    // THEN
    expect(separator).toHaveAttribute("aria-valuenow", "70");
  });
});
