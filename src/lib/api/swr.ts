"use client";

import useSWR, { useSWRConfig, type SWRConfiguration } from "swr";
import useSWRInfinite, { type SWRInfiniteConfiguration } from "swr/infinite";

import { apiGet, type Query } from "./client";
import { resolvePath, type ApiOptions, type ApiResult, type PathsWith } from "./openapi";
import { flattenCursorPages, type PageMeta } from "./pagination";
import { useWorkspaceId } from "./use-workspace-id";

export type WorkspaceKey = readonly [path: string, workspaceId: string, query: Query];

/** SWR key for workspace-scoped data. Null (no request) until a workspace is selected. */
export function workspaceKey(
  workspaceId: string | null,
  path: string | null,
  query: Query = {},
): WorkspaceKey | null {
  if (!workspaceId || !path) {
    return null;
  }

  return [path, workspaceId, query] as const;
}

function workspaceFetcher<T>([path, workspaceId, query]: WorkspaceKey): Promise<T> {
  return apiGet<T>(path, { query, workspaceId });
}

type GetOptions<P extends PathsWith<"get">> = Pick<ApiOptions<P, "get">, "params" | "query">;

/**
 * Fetches a workspace-scoped resource with typed path, parameters and response. Pass `null` as the
 * path to skip the request (for example while a dialog is closed). The key always contains the
 * workspace id, so switching workspace never shows another tenant's cached data.
 */
export function useApi<P extends PathsWith<"get">>(
  path: P | null,
  options?: GetOptions<P>,
  config?: SWRConfiguration<ApiResult<P, "get">>,
) {
  const workspaceId = useWorkspaceId();
  const resolved = path ? resolvePath(path, options?.params) : null;

  return useSWR<ApiResult<P, "get">, Error, WorkspaceKey | null>(
    workspaceKey(workspaceId, resolved, options?.query ?? {}),
    workspaceFetcher<ApiResult<P, "get">>,
    config,
  );
}

/**
 * Like {@link useApi} for paginated lists (offset `page` or `cursor` in the query): keeps the
 * previous page while the next one loads, so tables do not flash a skeleton between pages.
 */
export function useApiList<P extends PathsWith<"get">>(
  path: P | null,
  options?: GetOptions<P>,
  config?: SWRConfiguration<ApiResult<P, "get">>,
) {
  return useApi(path, options, { keepPreviousData: true, ...config });
}

/** GET paths whose response is a page (`{items, page}`). */
type PagedPath = {
  [P in PathsWith<"get">]: ApiResult<P, "get"> extends { items: unknown[]; page: PageMeta }
    ? P
    : never;
}[PathsWith<"get">];

type ItemOf<P extends PagedPath> =
  ApiResult<P, "get"> extends { items: (infer Item)[] } ? Item : never;

/**
 * A cursor-paged list that grows with "Load more" (timelines): every page is fetched with the
 * previous page's `nextCursor` and the items are concatenated. Keys carry the workspace id like
 * {@link useApi}.
 */
export function useApiInfiniteList<P extends PagedPath>(
  path: P | null,
  options?: GetOptions<P>,
  config?: SWRInfiniteConfiguration<ApiResult<P, "get">, Error>,
) {
  const workspaceId = useWorkspaceId();
  const resolved = path ? resolvePath(path, options?.params) : null;
  const query: Query = options?.query ?? {};
  const result = useSWRInfinite<ApiResult<P, "get">, Error>(
    (index, previous: { page: PageMeta } | null) => {
      if (index === 0) {
        return workspaceKey(workspaceId, resolved, query);
      }

      const cursor = previous?.page.nextCursor;

      return previous?.page.hasNext && cursor
        ? workspaceKey(workspaceId, resolved, { ...query, cursor })
        : null;
    },
    workspaceFetcher<ApiResult<P, "get">>,
    { revalidateFirstPage: false, ...config },
  );
  const { items, hasMore } = flattenCursorPages(
    result.data as { items: ItemOf<P>[]; page: PageMeta }[] | undefined,
  );

  return {
    items,
    hasMore,
    error: result.error,
    isLoading: result.isLoading,
    isLoadingMore: result.isValidating && result.size > (result.data?.length ?? 0),
    loadMore: () => result.setSize((size) => size + 1),
    mutate: result.mutate,
  };
}

function matchesPrefix(key: unknown, pathPrefixes: readonly string[]) {
  return (
    Array.isArray(key) &&
    typeof key[0] === "string" &&
    pathPrefixes.some((prefix) => (key[0] as string).startsWith(prefix))
  );
}

/**
 * Returns a function that revalidates every cached workspace resource whose path starts with one
 * of the prefixes, across all query variants (pages, filters). Call it after a successful mutation.
 * SWR leaves infinite lists ({@link useApiInfiniteList}) out of such filters; they refresh with
 * their own `mutate` and on focus.
 */
export function useRevalidate() {
  const { mutate } = useSWRConfig();

  return (...pathPrefixes: string[]) => mutate((key) => matchesPrefix(key, pathPrefixes));
}
