import { screen } from "@testing-library/react";

import { renderWithProviders } from "@/testing/render";

import { ListPagination } from "./list-pagination";

const offset = (overrides: object = {}) => ({
  number: 0,
  size: 20,
  totalElements: 45,
  hasNext: true,
  nextCursor: null,
  ...overrides,
});

const cursor = (overrides: object = {}) => ({
  number: null,
  size: 20,
  totalElements: null,
  hasNext: true,
  nextCursor: "c2",
  ...overrides,
});

describe("ListPagination", () => {
  it("given a counted offset list, when moving forward, then the next page is requested and the total shown", async () => {
    // GIVEN
    const onPageChange = vi.fn();
    const { user } = renderWithProviders(
      <ListPagination meta={offset()} itemCount={20} onPageChange={onPageChange} />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Next" }));

    // THEN
    expect(onPageChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByText("Page 1 of 3 · 45 total")).toBeInTheDocument();
  });

  it("given an uncounted offset list on a later page, when going back, then the range is shown without a total", async () => {
    // GIVEN
    const onPageChange = vi.fn();
    const { user } = renderWithProviders(
      <ListPagination
        meta={offset({ number: 2, totalElements: null, hasNext: false })}
        itemCount={7}
        onPageChange={onPageChange}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Previous" }));

    // THEN
    expect(onPageChange).toHaveBeenCalledWith(1);
    expect(screen.getByText("Showing 41–47")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.queryByText(/total/)).not.toBeInTheDocument();
  });

  it("given an empty uncounted page past the end, when rendering, then the page number is shown", () => {
    // WHEN
    renderWithProviders(
      <ListPagination
        meta={offset({ number: 4, totalElements: null, hasNext: false })}
        itemCount={0}
        onPageChange={vi.fn()}
      />,
    );

    // THEN
    expect(screen.getByText("Page 5")).toBeInTheDocument();
  });

  it.each([
    [offset({ totalElements: 7, hasNext: false }), "7 total"],
    [offset({ totalElements: 0, hasNext: false }), null],
    [offset({ totalElements: null, hasNext: false }), null],
    [cursor({ hasNext: false, nextCursor: null }), null],
  ])("given a single page %j, when rendering, then no controls are shown", (meta, text) => {
    // WHEN
    renderWithProviders(<ListPagination meta={meta} itemCount={7} onPageChange={vi.fn()} />);

    // THEN
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

    if (text) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("given a cursor list, when moving forward and back, then the cursor callbacks run", async () => {
    // GIVEN
    const onNextCursor = vi.fn();
    const onPreviousCursor = vi.fn();
    const { user } = renderWithProviders(
      <ListPagination
        meta={cursor()}
        itemCount={20}
        hasPreviousCursor
        onNextCursor={onNextCursor}
        onPreviousCursor={onPreviousCursor}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Previous" }));

    // THEN
    expect(onNextCursor).toHaveBeenCalledWith("c2");
    expect(onPreviousCursor).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Page|total/)).not.toBeInTheDocument();
  });

  it("given a cursor list on its last page, when rendering, then only Previous is enabled", () => {
    // WHEN
    renderWithProviders(
      <ListPagination
        meta={cursor({ hasNext: false, nextCursor: null })}
        itemCount={3}
        hasPreviousCursor
        onNextCursor={vi.fn()}
        onPreviousCursor={vi.fn()}
      />,
    );

    // THEN
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  });

  it("given no page yet, when rendering, then nothing is shown", () => {
    // WHEN
    renderWithProviders(<ListPagination meta={undefined} itemCount={0} />);

    // THEN
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
