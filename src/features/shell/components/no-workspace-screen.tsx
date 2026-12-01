"use client";

import { Building2, Plus } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { StandaloneScreen } from "@/components/standalone-screen";
import { Button } from "@/components/ui/button";
import type { Me } from "@/lib/auth/session-schema";

import { CreateWorkspaceDialog } from "./create-workspace-dialog";

/** Shown to signed-in users without a workspace (for example after self sign-up). */
export function NoWorkspaceScreen({ me }: { me: Me }) {
  return (
    <StandaloneScreen>
      <EmptyState
        className="max-w-md border bg-background"
        icon={Building2}
        title={`Welcome, ${me.user.displayName}`}
        description="Create a workspace, or open an invitation link from a teammate."
        action={
          <CreateWorkspaceDialog
            trigger={
              <Button>
                <Plus data-icon="inline-start" aria-hidden />
                Create workspace
              </Button>
            }
          />
        }
      />
    </StandaloneScreen>
  );
}
