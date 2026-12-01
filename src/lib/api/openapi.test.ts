import { http, HttpResponse } from "msw";

import { apiUrl, setCsrfCookie } from "@/testing/api";
import { server } from "@/testing/msw/server";

import { api, resolvePath } from "./openapi";

describe("resolvePath", () => {
  it.each([
    ["/api/v1/contacts/{id}", { id: "c1" }, "/api/v1/contacts/c1"],
    ["/api/v1/contacts/{id}", { id: "a b/c" }, "/api/v1/contacts/a%20b%2Fc"],
    [
      "/api/v1/workspaces/{workspaceId}/members/{userId}",
      { workspaceId: "w", userId: "u" },
      "/api/v1/workspaces/w/members/u",
    ],
    ["/api/v1/contacts", undefined, "/api/v1/contacts"],
  ])("given %s and %j, when resolving, then returns %s", (template, params, expected) => {
    // WHEN
    const path = resolvePath(template, params);

    // THEN
    expect(path).toBe(expected);
  });

  it.each([[{}], [{ id: "" }], [{ id: null }]])(
    "given missing parameter %j, when resolving, then it throws instead of calling a wrong URL",
    (params) => {
      // WHEN
      const resolve = () => resolvePath("/api/v1/contacts/{id}", params);

      // THEN
      expect(resolve).toThrow(/Missing path parameter "id"/);
    },
  );
});

describe("api", () => {
  it("given a typed call with path params, query and body, when sending, then the request is built from them", async () => {
    // GIVEN
    setCsrfCookie();
    let received: { url: string; body: unknown } | null = null;
    server.use(
      http.post(apiUrl("/api/v1/templates/t1/preview"), async ({ request }) => {
        received = { url: request.url, body: await request.json() };

        return HttpResponse.json({ subject: "Hi", html: "<p>Hi</p>", text: null });
      }),
    );

    // WHEN
    const result = await api.post("/api/v1/templates/{id}/preview", {
      params: { id: "t1" },
      body: { data: { name: "Ada" } },
    });

    // THEN
    expect(result.subject).toBe("Hi");
    expect(received).toEqual({
      url: apiUrl("/api/v1/templates/t1/preview"),
      body: { data: { name: "Ada" } },
    });
  });

  it("given each method, when calling, then the matching HTTP method is used", async () => {
    // GIVEN
    setCsrfCookie();
    const methods: string[] = [];
    server.use(
      http.all(apiUrl("/api/v1/webhook-endpoints/*"), ({ request }) => {
        methods.push(request.method);

        return request.method === "DELETE"
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json({});
      }),
    );

    // WHEN
    await api.get("/api/v1/webhook-endpoints/{id}", { params: { id: "w" } });
    await api.patch("/api/v1/webhook-endpoints/{id}", { params: { id: "w" }, body: {} });
    await api.delete("/api/v1/webhook-endpoints/{id}", { params: { id: "w" } });

    // THEN
    expect(methods).toEqual(["GET", "PATCH", "DELETE"]);
  });
});
