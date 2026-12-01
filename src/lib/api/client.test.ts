import { http, HttpResponse } from "msw";
import { z } from "zod";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { server } from "@/testing/msw/server";

import { apiDelete, apiGet, apiPatch, apiPost, apiPut, apiRequest, buildApiUrl } from "./client";
import { ApiError, NETWORK_ERROR_CODE } from "./errors";
import { setWorkspaceId } from "./workspace-store";

function captureRequests(
  method: "get" | "post" | "patch" | "put" | "delete",
  path: string,
  response?: () => Response,
) {
  const requests: Request[] = [];

  server.use(
    http[method](apiUrl(path), ({ request }) => {
      requests.push(request.clone());

      return response?.() ?? HttpResponse.json({ ok: true });
    }),
  );

  return requests;
}

function mockLocation(overrides: Partial<Location>) {
  vi.spyOn(window, "location", "get").mockReturnValue({
    pathname: "/",
    search: "",
    hash: "",
    ...overrides,
  } as Location);
}

describe("buildApiUrl", () => {
  it("given a path and query, when building, then empty values are skipped", () => {
    // WHEN
    const url = buildApiUrl("/api/v1/contacts", {
      status: ["QUEUED", "SENT"],
      search: "ada",
      subscribed: true,
      page: 0,
      empty: "",
      none: null,
      missing: undefined,
    });

    // THEN
    expect(url).toBe(
      `${apiUrl("/api/v1/contacts")}?status=QUEUED&status=SENT&search=ada&subscribed=true&page=0`,
    );
  });

  it("given a path without a leading slash, when building, then it is joined correctly", () => {
    // WHEN
    const url = buildApiUrl("api/v1/templates");

    // THEN
    expect(url).toBe(apiUrl("/api/v1/templates"));
  });
});

describe("apiRequest", () => {
  it("given a selected workspace, when calling a workspace-scoped endpoint, then the workspace header is sent", async () => {
    // GIVEN
    setWorkspaceId("ws-42");
    const requests = captureRequests("get", "/api/v1/contacts");

    // WHEN
    await apiGet("/api/v1/contacts");

    // THEN
    expect(requests[0]?.headers.get("X-Workspace-Id")).toBe("ws-42");
    expect(requests[0]?.headers.get("X-XSRF-TOKEN")).toBeNull();
  });

  it("given an explicit workspace, when calling, then it overrides the selected one", async () => {
    // GIVEN
    setWorkspaceId("ws-selected");
    const requests = captureRequests("get", "/api/v1/templates");

    // WHEN
    await apiGet("/api/v1/templates", { workspaceId: "ws-from-key" });

    // THEN
    expect(requests[0]?.headers.get("X-Workspace-Id")).toBe("ws-from-key");
  });

  it("given an identity endpoint, when calling without workspace scope, then no workspace header is sent", async () => {
    // GIVEN
    setWorkspaceId("ws-42");
    const requests = captureRequests("get", "/api/v1/setup/status");

    // WHEN
    await apiGet("/api/v1/setup/status", { workspaceScoped: false });

    // THEN
    expect(requests[0]?.headers.has("X-Workspace-Id")).toBe(false);
  });

  it("given an existing CSRF cookie, when sending an unsafe request, then the token is echoed with a JSON body", async () => {
    // GIVEN
    setCsrfCookie("cookie-token");
    const requests = captureRequests("post", "/api/v1/contacts");

    // WHEN
    await apiPost("/api/v1/contacts", { email: "ada@example.com" });

    // THEN
    expect(requests[0]?.headers.get("X-XSRF-TOKEN")).toBe("cookie-token");
    expect(requests[0]?.headers.get("Content-Type")).toBe("application/json");
    await expect(requests[0]?.json()).resolves.toEqual({ email: "ada@example.com" });
  });

  it("given no CSRF cookie, when concurrent unsafe requests are sent, then the token is bootstrapped once", async () => {
    // GIVEN
    let csrfCalls = 0;
    server.use(
      http.get(apiUrl("/api/v1/auth/csrf"), () => {
        csrfCalls += 1;
        document.cookie = "XSRF-TOKEN=fresh-token; path=/";

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const patches = captureRequests("patch", "/api/v1/contacts/1");
    const deletes = captureRequests(
      "delete",
      "/api/v1/contacts/2",
      () => new HttpResponse(null, { status: 204 }),
    );

    // WHEN
    await Promise.all([
      apiPatch("/api/v1/contacts/1", { subscribed: false }),
      apiDelete("/api/v1/contacts/2"),
    ]);

    // THEN
    expect(csrfCalls).toBe(1);
    expect(patches[0]?.headers.get("X-XSRF-TOKEN")).toBe("fresh-token");
    expect(deletes[0]?.headers.get("X-XSRF-TOKEN")).toBe("fresh-token");
  });

  it.each([["/api/v1/auth/login"], ["/api/v1/auth/logout"]])(
    "given %s replaced the session's CSRF cookie, when sending the next unsafe request, then the new token is sent",
    async (sessionPath) => {
      // GIVEN
      setCsrfCookie("old-session-token");
      server.use(
        http.post(apiUrl(sessionPath), () => {
          document.cookie = "XSRF-TOKEN=new-session-token; path=/";

          return new HttpResponse(null, { status: 204 });
        }),
      );
      const requests = captureRequests("post", "/api/v1/workspaces");
      await apiPost(sessionPath, {}, { workspaceScoped: false });

      // WHEN
      await apiPost("/api/v1/workspaces", { name: "Acme" }, { workspaceScoped: false });

      // THEN
      expect(requests[0]?.headers.get("X-XSRF-TOKEN")).toBe("new-session-token");
    },
  );

  it("given the CSRF endpoint sets no cookie, when sending an unsafe request, then it is sent without the header", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/auth/csrf"), () => new HttpResponse(null, { status: 204 })),
    );
    const requests = captureRequests("put", "/api/v1/things/1");

    // WHEN
    await apiPut("/api/v1/things/1", {});

    // THEN
    expect(requests[0]?.headers.has("X-XSRF-TOKEN")).toBe(false);
  });

  it("given a 204 response, when calling, then it resolves to undefined", async () => {
    // GIVEN
    setCsrfCookie();
    captureRequests("post", "/api/v1/auth/logout", () => new HttpResponse(null, { status: 204 }));

    // WHEN
    const result = await apiPost<unknown>("/api/v1/auth/logout");

    // THEN
    expect(result).toBeUndefined();
  });

  it("given a validation error, when calling, then a typed ApiError with field errors is thrown", async () => {
    // GIVEN
    setCsrfCookie();
    server.use(
      http.post(apiUrl("/api/v1/contacts"), () =>
        HttpResponse.json(
          apiErrorBody(400, "VALIDATION_FAILED", "The request is invalid.", [
            { field: "email", code: "INVALID", message: "must be a well-formed email address" },
          ]),
          { status: 400 },
        ),
      ),
    );

    // WHEN
    const request = apiPost("/api/v1/contacts", { email: "nope" });

    // THEN
    await expect(request).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      fieldErrors: [
        { field: "email", code: "INVALID", message: "must be a well-formed email address" },
      ],
    });
  });

  it("given a 401, when calling, then the user is sent to the login page with a safe returnTo", async () => {
    // GIVEN
    window.history.pushState({}, "", "/contacts?page=3");
    const assign = vi.fn();
    mockLocation({ assign, pathname: "/contacts", search: "?page=3", hash: "" });
    server.use(
      http.get(apiUrl("/api/v1/contacts"), () =>
        HttpResponse.json(apiErrorBody(401, "UNAUTHENTICATED"), { status: 401 }),
      ),
    );

    // WHEN
    const request = apiGet("/api/v1/contacts");

    // THEN
    await expect(request).rejects.toBeInstanceOf(ApiError);
    expect(assign).toHaveBeenCalledWith("/login?returnTo=%2Fcontacts%3Fpage%3D3");
  });

  it("given a 401 with redirects disabled, when calling, then no navigation happens", async () => {
    // GIVEN
    const assign = vi.fn();
    mockLocation({ assign, pathname: "/" });
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () =>
        HttpResponse.json(apiErrorBody(401, "UNAUTHENTICATED"), { status: 401 }),
      ),
    );

    // WHEN
    const request = apiGet("/api/v1/auth/me", { redirectOnUnauthorized: false });

    // THEN
    await expect(request).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    expect(assign).not.toHaveBeenCalled();
  });

  it("given a 401 on the login page, when calling, then it does not redirect to itself", async () => {
    // GIVEN
    const assign = vi.fn();
    mockLocation({ assign, pathname: "/login" });
    server.use(
      http.get(apiUrl("/api/v1/auth/me"), () =>
        HttpResponse.json(apiErrorBody(401, "UNAUTHENTICATED"), { status: 401 }),
      ),
    );

    // WHEN
    const request = apiGet("/api/v1/auth/me");

    // THEN
    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(assign).not.toHaveBeenCalled();
  });

  it("given a network failure, when calling, then a NETWORK_ERROR ApiError is thrown", async () => {
    // GIVEN
    server.use(http.get(apiUrl("/api/v1/contacts"), () => HttpResponse.error()));

    // WHEN
    const request = apiGet("/api/v1/contacts");

    // THEN
    const error: unknown = await request.catch((caught: unknown) => caught);
    expect(error).toMatchObject({ code: NETWORK_ERROR_CODE, status: 0 });
    expect((error as Error).message).toContain(`Cannot reach the LibreOutbox API at ${apiUrl("")}`);
  });

  it("given an aborted request, when calling, then the abort error propagates", async () => {
    // GIVEN
    const controller = new AbortController();
    controller.abort();
    captureRequests("get", "/api/v1/contacts");

    // WHEN
    const request = apiGet("/api/v1/contacts", { signal: controller.signal });

    // THEN
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
  });

  it("given a response schema, when the payload does not match, then the call fails instead of returning bad data", async () => {
    // GIVEN
    captureRequests("get", "/api/v1/setup/status", () =>
      HttpResponse.json({ setupRequired: "yes" }),
    );

    // WHEN
    const request = apiRequest("/api/v1/setup/status", {
      schema: z.object({ setupRequired: z.boolean() }),
    });

    // THEN
    await expect(request).rejects.toThrow();
  });

  it("given a non-JSON success body, when calling, then it resolves to undefined", async () => {
    // GIVEN
    captureRequests("get", "/api/v1/weird", () => new HttpResponse("not json", { status: 200 }));

    // WHEN
    const result = await apiGet("/api/v1/weird");

    // THEN
    expect(result).toBeUndefined();
  });
});

describe("apiRequest CSRF recovery", () => {
  function csrfRejection() {
    return HttpResponse.json(apiErrorBody(403, "CSRF_TOKEN_INVALID", "CSRF token missing"), {
      status: 403,
    });
  }

  it("given an expired CSRF token, when an unsafe request is rejected, then a fresh token is fetched and the request is retried once", async () => {
    // GIVEN
    setCsrfCookie("expired-token");
    const tokens: (string | null)[] = [];
    server.use(
      http.get(apiUrl("/api/v1/auth/csrf"), () => {
        document.cookie = "XSRF-TOKEN=fresh-token; path=/";

        return new HttpResponse(null, { status: 204 });
      }),
      http.post(apiUrl("/api/v1/contacts"), async ({ request }) => {
        tokens.push(request.headers.get("X-XSRF-TOKEN"));
        await expect(request.json()).resolves.toEqual({ email: "ada@example.com" });

        return tokens.length === 1 ? csrfRejection() : HttpResponse.json({ id: "c1" });
      }),
    );

    // WHEN
    const result = await apiPost<unknown>("/api/v1/contacts", { email: "ada@example.com" });

    // THEN
    expect(result).toEqual({ id: "c1" });
    expect(tokens).toEqual(["expired-token", "fresh-token"]);
  });

  it("given concurrent requests with an expired token, when all are rejected, then the token is refreshed only once", async () => {
    // GIVEN
    setCsrfCookie("expired-token");
    let csrfCalls = 0;
    server.use(
      http.get(apiUrl("/api/v1/auth/csrf"), async () => {
        csrfCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
        document.cookie = "XSRF-TOKEN=fresh-token; path=/";

        return new HttpResponse(null, { status: 204 });
      }),
      http.patch(apiUrl("/api/v1/contacts/:id"), ({ request }) =>
        request.headers.get("X-XSRF-TOKEN") === "fresh-token"
          ? HttpResponse.json({ ok: true })
          : csrfRejection(),
      ),
    );

    // WHEN
    const results = await Promise.all([
      apiPatch("/api/v1/contacts/1", {}),
      apiPatch("/api/v1/contacts/2", {}),
      apiPatch("/api/v1/contacts/3", {}),
    ]);

    // THEN
    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(csrfCalls).toBe(1);
  });

  it("given the retry is rejected again, when calling, then the CSRF error is reported without a loop", async () => {
    // GIVEN
    setCsrfCookie("expired-token");
    let attempts = 0;
    server.use(
      http.delete(apiUrl("/api/v1/contacts/1"), () => {
        attempts += 1;

        return csrfRejection();
      }),
    );

    // WHEN
    const request = apiDelete("/api/v1/contacts/1");

    // THEN
    await expect(request).rejects.toMatchObject({ status: 403, code: "CSRF_TOKEN_INVALID" });
    expect(attempts).toBe(2);
  });

  it("given a permission error, when an unsafe request is rejected with FORBIDDEN, then it is not retried", async () => {
    // GIVEN
    setCsrfCookie();
    let attempts = 0;
    server.use(
      http.post(apiUrl("/api/v1/contacts"), () => {
        attempts += 1;

        return HttpResponse.json(apiErrorBody(403, "FORBIDDEN", "No"), { status: 403 });
      }),
    );

    // WHEN
    const request = apiPost("/api/v1/contacts", {});

    // THEN
    await expect(request).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(attempts).toBe(1);
  });

  it("given a safe request answered with a CSRF error, when calling, then it is not retried", async () => {
    // GIVEN
    let attempts = 0;
    server.use(
      http.get(apiUrl("/api/v1/contacts"), () => {
        attempts += 1;

        return csrfRejection();
      }),
    );

    // WHEN
    const request = apiGet("/api/v1/contacts");

    // THEN
    await expect(request).rejects.toMatchObject({ code: "CSRF_TOKEN_INVALID" });
    expect(attempts).toBe(1);
  });
});
