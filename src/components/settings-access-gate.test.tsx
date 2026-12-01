import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { apiUrl } from "@/testing/api";
import { buildMe } from "@/testing/fixtures";
import { server } from "@/testing/msw/server";
import { renderWithProviders } from "@/testing/render";

import { SettingsAccessGate } from "./settings-access-gate";

function renderGate(role: "OWNER" | "ADMIN" | "EDITOR" | "VIEWER", path: string) {
  window.history.replaceState({}, "", path);
  server.use(http.get(apiUrl("/api/v1/auth/me"), () => HttpResponse.json(buildMe(role))));

  return renderWithProviders(
    <SettingsAccessGate>
      <p>Page content</p>
    </SettingsAccessGate>,
  );
}

describe("SettingsAccessGate", () => {
  it.each([
    ["VIEWER", "/settings/api-keys", "You cannot open API keys"],
    ["EDITOR", "/settings/webhooks", "You cannot open Webhooks"],
    ["EDITOR", "/settings/audit-log", "You cannot open Audit log"],
  ] as const)(
    "given a %s on %s, when the page renders, then it explains the missing access",
    async (role, path, title) => {
      // WHEN
      renderGate(role, path);

      // THEN
      expect(await screen.findByText(title)).toBeInTheDocument();
      expect(screen.queryByText("Page content")).not.toBeInTheDocument();
    },
  );

  it.each([
    ["ADMIN", "/settings/api-keys"],
    ["VIEWER", "/settings/members"],
    ["VIEWER", "/settings/unknown"],
  ] as const)(
    "given a %s on %s, when the page renders, then the page is shown",
    async (role, path) => {
      // WHEN
      renderGate(role, path);

      // THEN
      expect(await screen.findByText("Page content")).toBeInTheDocument();
    },
  );
});
