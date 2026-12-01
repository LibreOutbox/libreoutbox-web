import { render, renderHook, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { SWRConfig } from "swr";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setWorkspaceId } from "@/lib/api/workspace-store";

import { WORKSPACE_ID } from "./fixtures";

type Options = RenderOptions & {
  /** Selected workspace (default: the fixture workspace). Pass null for none. */
  workspaceId?: string | null;
};

function TestProviders({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{ provider: () => new Map(), dedupingInterval: 0, shouldRetryOnError: false }}
    >
      <TooltipProvider>
        {children}
        <Toaster />
      </TooltipProvider>
    </SWRConfig>
  );
}

/** Renders with a fresh SWR cache, providers and a ready `user-event` instance. */
export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const { workspaceId = WORKSPACE_ID, ...renderOptions } = options;

  setWorkspaceId(workspaceId);

  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: TestProviders, ...renderOptions }),
  };
}

/** Renders a hook with a fresh SWR cache and the fixture workspace selected. */
export function renderHookWithProviders<Result, Props>(
  hook: (props: Props) => Result,
  options: { initialProps?: Props; workspaceId?: string | null } = {},
) {
  const { workspaceId = WORKSPACE_ID, initialProps } = options;

  setWorkspaceId(workspaceId);

  return renderHook(hook, { wrapper: TestProviders, initialProps });
}
