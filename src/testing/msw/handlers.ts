import { http, HttpResponse } from "msw";

import { apiUrl, page } from "../api";
import { buildContact, buildMe, buildTemplateVariables } from "../fixtures";

/**
 * Handlers every test gets: CSRF bootstrap, an OWNER session, and the template editor's
 * supporting reads (an empty preview context, its variables, a rendered preview and a contact
 * search). Override with `server.use`.
 */
export const defaultHandlers = [
  http.get(apiUrl("/api/v1/auth/csrf"), () => {
    document.cookie = "XSRF-TOKEN=bootstrapped-token; path=/";

    return new HttpResponse(null, { status: 204 });
  }),
  http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe())),
  http.get(apiUrl("/api/v1/templates/:id/preview-context"), ({ params }) =>
    HttpResponse.json({ templateId: String(params.id), data: {} }),
  ),
  http.put(apiUrl("/api/v1/templates/:id/preview-context"), async ({ params, request }) => {
    const body = (await request.json()) as { contactId?: string; data?: Record<string, unknown> };

    return HttpResponse.json({
      templateId: String(params.id),
      contactId: body.contactId,
      data: body.data ?? {},
      updatedAt: "2026-11-02T00:00:00Z",
    });
  }),
  http.get(apiUrl("/api/v1/templates/:id/variables"), () =>
    HttpResponse.json(buildTemplateVariables()),
  ),
  http.post(apiUrl("/api/v1/templates/:id/preview"), () =>
    HttpResponse.json({ subject: "Rendered subject", html: "<p>Hi Ada</p>", text: "Hi Ada" }),
  ),
  http.get(apiUrl("/api/v1/contacts"), () => HttpResponse.json(page([buildContact()]))),
  http.get(apiUrl("/api/v1/contacts/:id"), ({ params }) =>
    HttpResponse.json(buildContact({ id: String(params.id) })),
  ),
];
