/** Base URL the tests configure through `NEXT_PUBLIC_LIBREOUTBOX_API_URL` (see vitest.config.mts). */
export const TEST_API_URL = "http://api.libreoutbox.test";

export function apiUrl(path: string) {
  return `${TEST_API_URL}${path}`;
}

export function setCsrfCookie(value = "csrf-token") {
  document.cookie = `XSRF-TOKEN=${value}; path=/`;
}

type PageMetaFixture = {
  number: number | null;
  size: number;
  totalElements: number | null;
  hasNext: boolean;
  nextCursor: string | null;
};

/** An offset page (`page`, `size`, `sort`) in the API's common page shape. */
export function page<T>(items: T[], overrides: Partial<PageMetaFixture> = {}) {
  return {
    items,
    page: {
      number: 0,
      size: 20,
      totalElements: items.length,
      hasNext: false,
      nextCursor: null,
      ...overrides,
    } satisfies PageMetaFixture,
  };
}

/** A cursor page (`cursor`, `size`): never counted; `nextCursor` is set when more follow. */
export function cursorPage<T>(items: T[], nextCursor: string | null = null) {
  return {
    items,
    page: {
      number: null,
      size: 20,
      totalElements: null,
      hasNext: nextCursor !== null,
      nextCursor,
    } satisfies PageMetaFixture,
  };
}

/** An error body in the contract's envelope (`{error: {...}, timestamp, path, traceId}`). */
export function apiErrorBody(
  _status: number,
  code: string,
  message = "The request is invalid.",
  fields: {
    field: string;
    code?: string;
    message: string;
    line?: number;
    column?: number;
    partial?: string;
  }[] = [],
) {
  return {
    error: {
      code,
      message,
      ...(fields.length > 0
        ? { fields: fields.map((field) => ({ code: "INVALID", ...field })) }
        : {}),
    },
    timestamp: "2026-11-29T10:00:00Z",
    path: "/api/v1/test",
    traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
  };
}
