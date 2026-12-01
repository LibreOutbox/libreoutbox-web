import { act, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { server } from "@/testing/msw/server";
import { renderHookWithProviders } from "@/testing/render";

import { usePreviewContextState } from "./use-preview-context";

function mockContext(context: object) {
  const saves: unknown[] = [];
  server.use(
    http.get(apiUrl("/api/v1/templates/t1/preview-context"), () =>
      HttpResponse.json({ templateId: "t1", ...context }),
    ),
    http.put(apiUrl("/api/v1/templates/t1/preview-context"), async ({ request }) => {
      const body = (await request.json()) as { contactId?: string; data?: object };
      saves.push(body);

      return HttpResponse.json({ templateId: "t1", ...body, updatedAt: "2026-11-02T00:00:00Z" });
    }),
  );

  return saves;
}

function renderContext(canSave = true) {
  return renderHookWithProviders(() =>
    usePreviewContextState("t1", { canSave, seed: () => ({ orderId: "Sample orderId" }) }),
  );
}

describe("usePreviewContextState", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given a context that was never saved, when loaded, then the data is seeded and not saved", async () => {
    // GIVEN
    const saves = mockContext({ data: {} });

    // WHEN
    const { result } = renderContext();

    // THEN
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.input).toEqual({ contactId: null, data: { orderId: "Sample orderId" } });
    expect(result.current.saveState.kind).toBe("idle");
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(saves).toEqual([]);
  });

  it("given a stored context, when loaded, then its contact and data are restored", async () => {
    // GIVEN
    mockContext({ contactId: "c1", data: { a: 1 }, updatedAt: "2026-11-01T00:00:00Z" });

    // WHEN
    const { result } = renderContext();

    // THEN
    await waitFor(() => {
      expect(result.current.input).toEqual({ contactId: "c1", data: { a: 1 } });
    });
    expect(result.current.dataText).toBe('{\n  "a": 1\n}');
  });

  it("given edits to the contact and data, when they settle, then the context is saved once", async () => {
    // GIVEN
    const saves = mockContext({ data: { a: 1 }, updatedAt: "2026-11-01T00:00:00Z" });
    const { result } = renderContext();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // WHEN
    act(() => {
      result.current.setContactId("c9");
      result.current.setDataText('{"a": 2}');
    });

    // THEN
    expect(result.current.saveState.kind).toBe("pending");
    await waitFor(() => {
      expect(result.current.saveState.kind).toBe("saved");
    });
    expect(saves).toEqual([{ contactId: "c9", data: { a: 2 } }]);
  });

  it("given invalid data, when edited, then nothing is saved and there is no input", async () => {
    // GIVEN
    const saves = mockContext({ data: {}, updatedAt: "2026-11-01T00:00:00Z" });
    const { result } = renderContext();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // WHEN
    act(() => {
      result.current.setDataText("{oops");
    });

    // THEN
    expect(result.current.input).toBeNull();
    expect(result.current.parsed.ok).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(saves).toEqual([]);
  });

  it("given no write permission, when edited, then the change is used but not saved", async () => {
    // GIVEN
    const saves = mockContext({ data: {}, updatedAt: "2026-11-01T00:00:00Z" });
    const { result } = renderContext(false);
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // WHEN
    act(() => {
      result.current.setDataText('{"b": true}');
    });

    // THEN
    expect(result.current.input).toEqual({ contactId: null, data: { b: true } });
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(saves).toEqual([]);
  });

  it("given the server rejects the save, when saving, then the error is shown and can be retried", async () => {
    // GIVEN
    mockContext({ data: {}, updatedAt: "2026-11-01T00:00:00Z" });
    let reject = true;
    server.use(
      http.put(apiUrl("/api/v1/templates/t1/preview-context"), () =>
        reject
          ? HttpResponse.json(
              apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
                { field: "contactId", code: "NOT_FOUND", message: "is not a contact" },
              ]),
              { status: 400 },
            )
          : HttpResponse.json({ templateId: "t1", data: {}, updatedAt: "2026-11-02T00:00:00Z" }),
      ),
    );
    const { result } = renderContext();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    act(() => {
      result.current.setContactId("gone");
    });
    await waitFor(() => {
      expect(result.current.saveState.kind).toBe("error");
    });

    // WHEN
    reject = false;
    act(() => {
      result.current.retry();
    });

    // THEN
    await waitFor(() => {
      expect(result.current.saveState.kind).toBe("saved");
    });
  });

  it("given the context cannot be loaded, when mounted, then the error is exposed", async () => {
    // GIVEN
    server.use(
      http.get(apiUrl("/api/v1/templates/t1/preview-context"), () =>
        HttpResponse.json(apiErrorBody(404, "NOT_FOUND", "Gone"), { status: 404 }),
      ),
    );

    // WHEN
    const { result } = renderContext();

    // THEN
    await waitFor(() => {
      expect(result.current.error).toBeDefined();
    });
    expect(result.current.loading).toBe(false);
  });
});
