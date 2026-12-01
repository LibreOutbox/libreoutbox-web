import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { SWRConfig } from "swr";

import { apiUrl, cursorPage, page } from "@/testing/api";
import { server } from "@/testing/msw/server";

import { useApi, useApiInfiniteList, useApiList, useRevalidate, workspaceKey } from "./swr";
import { setWorkspaceId } from "./workspace-store";

function wrapper({ children }: { children: ReactNode }) {
  return (
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>{children}</SWRConfig>
  );
}

describe("workspaceKey", () => {
  it.each([
    [null, "/api/v1/contacts", null],
    ["ws", null, null],
    ["ws", "/api/v1/contacts", ["/api/v1/contacts", "ws", {}]],
  ])(
    "given workspace %j and path %j, when building the key, then returns %j",
    (workspaceId, path, expected) => {
      // WHEN
      const key = workspaceKey(workspaceId, path);

      // THEN
      expect(key).toEqual(expected);
    },
  );
});

describe("useApi", () => {
  it("given a selected workspace, when loading a list, then the page is fetched with the workspace header", async () => {
    // GIVEN
    setWorkspaceId("ws-1");
    let workspaceHeader: string | null = null;
    server.use(
      http.get(apiUrl("/api/v1/contacts"), ({ request }) => {
        workspaceHeader = request.headers.get("X-Workspace-Id");
        expect(new URL(request.url).searchParams.get("page")).toBe("0");

        return HttpResponse.json(page([{ id: "c1" }]));
      }),
    );

    // WHEN
    const { result } = renderHook(() => useApiList("/api/v1/contacts", { query: { page: 0 } }), {
      wrapper,
    });

    // THEN
    await waitFor(() => {
      expect(result.current.data?.items).toEqual([{ id: "c1" }]);
    });
    expect(workspaceHeader).toBe("ws-1");
  });

  it("given no workspace, when using a resource, then nothing is requested", () => {
    // WHEN
    const { result } = renderHook(() => useApi("/api/v1/contacts"), { wrapper });

    // THEN
    expect(result.current.data).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
  });

  it("given cached resources, when revalidating by prefix, then matching keys refetch", async () => {
    // GIVEN
    setWorkspaceId("ws-1");
    let calls = 0;
    server.use(
      http.get(apiUrl("/api/v1/templates"), () => {
        calls += 1;

        return HttpResponse.json([]);
      }),
    );
    const { result } = renderHook(
      () => ({ list: useApi("/api/v1/templates"), revalidate: useRevalidate() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.list.data).toBeDefined();
    });

    // WHEN
    await result.current.revalidate("/api/v1/contacts", "/api/v1/templates");

    // THEN
    await waitFor(() => {
      expect(calls).toBe(2);
    });
  });

  it("given path parameters, when loading, then they are encoded into the path", async () => {
    // GIVEN
    setWorkspaceId("ws-1");
    server.use(http.get(apiUrl("/api/v1/contacts/a%2Fb"), () => HttpResponse.json({ id: "a/b" })));

    // WHEN
    const { result } = renderHook(
      () => useApi("/api/v1/contacts/{id}", { params: { id: "a/b" } }),
      {
        wrapper,
      },
    );

    // THEN
    await waitFor(() => {
      expect(result.current.data).toEqual({ id: "a/b" });
    });
  });

  it("given a null path, when rendering, then nothing is requested", () => {
    // GIVEN
    setWorkspaceId("ws-1");

    // WHEN
    const { result } = renderHook(() => useApi(null), { wrapper });

    // THEN
    expect(result.current.isLoading).toBe(false);
  });
});

describe("useApiInfiniteList", () => {
  it("given a cursor list, when loading more, then the next page is fetched with the cursor and appended", async () => {
    // GIVEN
    setWorkspaceId("ws-1");
    const cursors: (string | null)[] = [];
    server.use(
      http.get(apiUrl("/api/v1/contacts/c1/activity"), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        cursors.push(cursor);

        return HttpResponse.json(
          cursor === "next" ? cursorPage([{ id: "a2" }]) : cursorPage([{ id: "a1" }], "next"),
        );
      }),
    );
    const { result } = renderHook(
      () =>
        useApiInfiniteList("/api/v1/contacts/{id}/activity", {
          params: { id: "c1" },
          query: { size: 1 },
        }),
      { wrapper },
    );
    await waitFor(() => {
      expect(result.current.hasMore).toBe(true);
    });

    // WHEN
    await act(async () => {
      await result.current.loadMore();
    });

    // THEN
    await waitFor(() => {
      expect(result.current.items.map((item) => item.id)).toEqual(["a1", "a2"]);
    });
    expect(result.current.hasMore).toBe(false);
    expect(cursors).toEqual([null, "next"]);
  });

  it("given no workspace, when rendering, then nothing is requested", () => {
    // GIVEN
    setWorkspaceId(null);

    // WHEN
    const { result } = renderHook(
      () => useApiInfiniteList("/api/v1/contacts/{id}/activity", { params: { id: "c1" } }),
      { wrapper },
    );

    // THEN
    expect(result.current.items).toEqual([]);
    expect(result.current.hasMore).toBe(false);
  });
});
