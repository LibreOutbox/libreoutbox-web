import { act, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiErrorBody, apiUrl, setCsrfCookie } from "@/testing/api";
import { server } from "@/testing/msw/server";
import { renderHookWithProviders } from "@/testing/render";

import type { PreviewInput } from "../lib/preview-context";
import { lastGoodPreview, useLivePreview } from "./use-live-preview";

type Props = { revision: string; input: PreviewInput | null };

function recordPreviews(respond?: (body: unknown) => Response) {
  const bodies: unknown[] = [];
  server.use(
    http.post(apiUrl("/api/v1/templates/t1/preview"), async ({ request }) => {
      const body = await request.json();
      bodies.push(body);

      return (
        respond?.(body) ??
        HttpResponse.json({ subject: `Render ${String(bodies.length)}`, html: "<p>x</p>" })
      );
    }),
  );

  return bodies;
}

function renderPreview(initialProps: Props) {
  return renderHookWithProviders(
    ({ revision, input }: Props) => useLivePreview("t1", revision, input),
    { initialProps },
  );
}

describe("useLivePreview", () => {
  beforeEach(() => {
    setCsrfCookie();
  });

  it("given a contact and data, when mounted, then the saved draft is rendered for them", async () => {
    // GIVEN
    const bodies = recordPreviews();

    // WHEN
    const { result } = renderPreview({
      revision: "r1",
      input: { contactId: "c1", data: { a: 1 } },
    });

    // THEN
    await waitFor(() => {
      expect(result.current.state.kind).toBe("ready");
    });
    expect(bodies).toEqual([{ contactId: "c1", data: { a: 1 } }]);
  });

  it("given quick data edits, when they settle, then only the last one is rendered", async () => {
    // GIVEN
    const bodies = recordPreviews();
    const { result, rerender } = renderPreview({
      revision: "r1",
      input: { contactId: "c1", data: {} },
    });
    await waitFor(() => {
      expect(result.current.state.kind).toBe("ready");
    });

    // WHEN
    rerender({ revision: "r1", input: { contactId: "c1", data: { a: 1 } } });
    rerender({ revision: "r1", input: { contactId: "c1", data: { a: 12 } } });

    // THEN
    await waitFor(() => {
      expect(bodies).toHaveLength(2);
    });
    expect(bodies[1]).toEqual({ contactId: "c1", data: { a: 12 } });
  });

  it("given a new saved revision, when it arrives, then it is rendered again", async () => {
    // GIVEN
    const bodies = recordPreviews();
    const input = { contactId: null, data: {} };
    const { result, rerender } = renderPreview({ revision: "r1", input });
    await waitFor(() => {
      expect(result.current.state.kind).toBe("ready");
    });

    // WHEN
    rerender({ revision: "r2", input });

    // THEN
    await waitFor(() => {
      expect(bodies).toHaveLength(2);
    });
  });

  it("given invalid data, when it is being edited, then the last good render is kept without a request", async () => {
    // GIVEN
    const bodies = recordPreviews();
    const { result, rerender } = renderPreview({
      revision: "r1",
      input: { contactId: null, data: {} },
    });
    await waitFor(() => {
      expect(result.current.state.kind).toBe("ready");
    });

    // WHEN
    rerender({ revision: "r1", input: null });

    // THEN
    expect(result.current.state.kind).toBe("ready");
    expect(bodies).toHaveLength(1);
  });

  it("given a render error, when previewing, then the problems are reported and the last good render is kept", async () => {
    // GIVEN
    let fail = false;
    recordPreviews(() =>
      fail
        ? HttpResponse.json(
            apiErrorBody(400, "VALIDATION_FAILED", "Invalid", [
              { field: "template", code: "RENDER_MISSING_VARIABLE", message: "data.a is missing" },
            ]),
            { status: 400 },
          )
        : HttpResponse.json({ subject: "Good", html: "<p>good</p>" }),
    );
    const { result } = renderPreview({ revision: "r1", input: { contactId: null, data: {} } });
    await waitFor(() => {
      expect(result.current.state.kind).toBe("ready");
    });

    // WHEN
    fail = true;
    act(() => {
      result.current.refresh();
    });

    // THEN
    await waitFor(() => {
      expect(result.current.state.kind).toBe("failed");
    });
    expect(lastGoodPreview(result.current.state)?.subject).toBe("Good");
  });

  it.each([
    [503, "SERVICE_UNAVAILABLE", "unavailable"],
    [500, "INTERNAL_ERROR", "error"],
  ])("given a %i response, when previewing, then the state is %s", async (status, code, kind) => {
    // GIVEN
    recordPreviews(() => HttpResponse.json(apiErrorBody(status, code, "Down"), { status }));

    // WHEN
    const { result } = renderPreview({ revision: "r1", input: { contactId: null, data: {} } });

    // THEN
    await waitFor(() => {
      expect(result.current.state.kind).toBe(kind);
    });
    expect(lastGoodPreview(result.current.state)).toBeNull();
  });
});
