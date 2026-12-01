import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";

import { resetClientRuntimeEnvForTests } from "@/config/runtime-env";
import { resetCsrfStateForTests } from "@/lib/api/client";
import { resetWorkspaceStoreForTests } from "@/lib/api/workspace-store";

import { installDomPolyfills } from "./dom-polyfills";
import { resetNavigationMock } from "./next-navigation-mock";
import { server } from "./msw/server";

vi.mock("next/navigation", () => import("./next-navigation-mock"));
vi.mock("next/font/local", () => import("./next-font-local-mock"));

installDomPolyfills();

const unhandledRequests: string[] = [];

beforeAll(() => {
  server.listen({
    onUnhandledFrame: ({ frame, defaults }) => {
      unhandledRequests.push((frame as { request?: Request }).request?.url ?? "unknown request");
      defaults.error();
    },
  });
});

afterEach(() => {
  const unhandled = unhandledRequests.splice(0);

  if (unhandled.length > 0) {
    throw new Error(`Unhandled API requests (add an MSW handler): ${unhandled.join(", ")}`);
  }

  cleanup();
  resetNavigationMock();
  server.resetHandlers();
  resetCsrfStateForTests();
  resetWorkspaceStoreForTests();
  resetClientRuntimeEnvForTests();
  window.localStorage.clear();
  document.cookie.split("; ").forEach((cookie) => {
    const name = cookie.split("=")[0];

    if (name) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    }
  });
});

afterAll(() => {
  server.close();
});
