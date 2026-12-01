import { act, renderHook } from "@testing-library/react";

import { routerMock, setTestLocation } from "@/testing/next-navigation-mock";

import { useCursorPager } from "./use-cursor-pager";
import { useListParams } from "./use-list-params";

describe("useListParams", () => {
  it("given URL parameters, when reading, then page, size, q, sort and filters are parsed and clamped", () => {
    // GIVEN
    setTestLocation("/contacts?page=2&size=500&q=ada&sort=email,desc&status=FAILED");

    // WHEN
    const { result } = renderHook(() => useListParams(["status"], { sortable: ["email"] }));

    // THEN
    expect(result.current).toMatchObject({
      page: 2,
      size: 100,
      q: "ada",
      sort: { field: "email", direction: "desc" },
      filters: { status: "FAILED" },
      isFiltered: true,
    });
  });

  it("given a sort field outside the allow-list, when reading, then the default order is used", () => {
    // GIVEN
    setTestLocation("/contacts?sort=password,asc");

    // WHEN
    const { result } = renderHook(() => useListParams([], { sortable: ["email"] }));

    // THEN
    expect(result.current.sort).toBeNull();
    expect(result.current.isFiltered).toBe(false);
  });

  it("given a later page, when the search, a filter or the sort changes, then the list restarts and empty values are removed", () => {
    // GIVEN
    setTestLocation("/contacts?page=3&cursor=abc&q=old");
    const { result } = renderHook(() => useListParams(["subscribed"], { sortable: ["email"] }));

    // WHEN
    act(() => {
      result.current.setQuery("  grace ");
    });
    act(() => {
      result.current.setFilter("subscribed", "true");
    });
    act(() => {
      result.current.setQuery("");
    });
    act(() => {
      result.current.setSort({ field: "email", direction: "asc" });
    });

    // THEN
    expect(routerMock.replace).toHaveBeenNthCalledWith(1, "/contacts?q=grace", { scroll: false });
    expect(routerMock.replace).toHaveBeenNthCalledWith(3, "/contacts?subscribed=true", {
      scroll: false,
    });
    expect(routerMock.replace).toHaveBeenLastCalledWith(
      "/contacts?subscribed=true&sort=email%2Casc",
      { scroll: false },
    );
  });

  it("given a page change, when going to a negative page, then it stays on the first page", () => {
    // GIVEN
    setTestLocation("/contacts?page=1");
    const { result } = renderHook(() => useListParams());

    // WHEN
    act(() => {
      result.current.pagination.onPageChange(-1);
    });

    // THEN
    expect(routerMock.replace).toHaveBeenLastCalledWith("/contacts", { scroll: false });
  });

  it("given a cursor list, when paging forward twice and back twice, then the cursors unwind to the first page", () => {
    // GIVEN
    setTestLocation("/messages");
    const { result } = renderHook(() => useListParams());

    // WHEN
    act(() => {
      result.current.pagination.onNextCursor("c2");
    });
    act(() => {
      result.current.pagination.onNextCursor("c3");
    });
    const onThirdPage = result.current.pagination.hasPreviousCursor;
    act(() => {
      result.current.pagination.onPreviousCursor();
    });
    act(() => {
      result.current.pagination.onPreviousCursor();
    });

    // THEN
    expect(onThirdPage).toBe(true);
    expect(routerMock.replace.mock.calls.map(([href]) => href)).toEqual([
      "/messages?cursor=c2",
      "/messages?cursor=c3",
      "/messages?cursor=c2",
      "/messages",
    ]);
    expect(result.current.pagination.hasPreviousCursor).toBe(false);
  });

  it("given a reloaded cursor page without history, when going back, then the first page opens", () => {
    // GIVEN
    setTestLocation("/messages?cursor=c5&status=SENT");
    const { result } = renderHook(() => useListParams(["status"]));

    // WHEN
    act(() => {
      result.current.pagination.onPreviousCursor();
    });

    // THEN
    expect(routerMock.replace).toHaveBeenLastCalledWith("/messages?status=SENT", {
      scroll: false,
    });
  });
});

describe("useCursorPager", () => {
  it("given an embedded cursor list, when paging and resetting, then the cursor follows in memory", () => {
    // GIVEN
    const { result } = renderHook(() => useCursorPager());

    // WHEN
    act(() => {
      result.current.pagination.onNextCursor("c2");
    });
    act(() => {
      result.current.pagination.onNextCursor("c3");
    });
    act(() => {
      result.current.pagination.onPreviousCursor();
    });
    const afterBack = result.current.cursor;
    act(() => {
      result.current.reset();
    });

    // THEN
    expect(afterBack).toBe("c2");
    expect(result.current.cursor).toBe("");
    expect(result.current.pagination.hasPreviousCursor).toBe(false);
  });
});
