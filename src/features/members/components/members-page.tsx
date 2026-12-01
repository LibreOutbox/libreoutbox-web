"use client";

import { Trash2, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { InfoTip } from "@/components/info-tip";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/auth/permissions";
import { useCurrentWorkspace, usePermissions } from "@/lib/auth/use-current-workspace";
import { useSession } from "@/lib/auth/use-session";
import { formatDate } from "@/lib/format";

import {
  membersPrefix,
  removeMember,
  revokeInvitation,
  updateMemberRole,
  useInvitations,
  useMembers,
  type Invitation,
  type Member,
} from "../api/members";
import { InviteMemberDialog } from "./invite-member-dialog";

/** Admins cannot hand out the owner role; only owners can. */
function assignableRoles(currentRole: Role | null): readonly Role[] {
  return currentRole === "OWNER" ? ROLES : ROLES.filter((role) => role !== "OWNER");
}

export function MembersPage() {
  const { data: me } = useSession();
  const workspace = useCurrentWorkspace();
  const { can, role } = usePermissions();
  const revalidate = useRevalidate();
  const manage = can("members:manage");
  const [memberPage, setMemberPage] = useState(0);
  const [invitationPage, setInvitationPage] = useState(0);
  const members = useMembers(memberPage);
  const invitations = useInvitations(manage, invitationPage);
  const workspaceId = workspace?.id ?? null;
  const roles = assignableRoles(role);

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action();

      if (workspaceId) {
        await revalidate(membersPrefix(workspaceId));
      }

      toast.success(message);
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    }
  }

  const memberColumns: DataTableColumn<Member>[] = [
    {
      id: "member",
      header: "Member",
      cell: (member) => (
        <div>
          <p className="font-medium">
            {member.displayName}{" "}
            {member.userId === me?.user.id ? <Badge variant="secondary">You</Badge> : null}
          </p>
          <p className="text-xs text-muted-foreground">{member.email}</p>
        </div>
      ),
    },
    {
      id: "role",
      header: "Role",
      cell: (member) =>
        manage && workspaceId && (role === "OWNER" || member.role !== "OWNER") ? (
          <NativeSelect
            size="sm"
            aria-label={`Role for ${member.email}`}
            value={member.role}
            onChange={(event) => {
              const next = event.target.value as Role;
              void run(
                () => updateMemberRole(workspaceId, member.userId, next),
                `${member.email} is now ${ROLE_LABELS[next]}`,
              ).catch(() => undefined);
            }}
          >
            {(member.role === "OWNER" ? ROLES : roles).map((option) => (
              <NativeSelectOption key={option} value={option}>
                {ROLE_LABELS[option]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : (
          ROLE_LABELS[member.role]
        ),
    },
    {
      id: "joined",
      header: "Joined",
      cell: (member) => (
        <span className="text-muted-foreground">{formatDate(member.joinedAt)}</span>
      ),
      className: "hidden md:table-cell",
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-12 text-right",
      cell: (member) =>
        manage &&
        workspaceId &&
        member.userId !== me?.user.id &&
        (role === "OWNER" || member.role !== "OWNER") ? (
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${member.email}`}
                title="Remove member"
              >
                <Trash2 aria-hidden />
              </Button>
            }
            title={`Remove ${member.displayName}?`}
            description="They lose access to this workspace immediately. Their past actions stay in the audit log."
            confirmLabel="Remove member"
            destructive
            onConfirm={() =>
              run(() => removeMember(workspaceId, member.userId), `${member.email} removed`)
            }
          />
        ) : null,
    },
  ];

  const invitationColumns: DataTableColumn<Invitation>[] = [
    { id: "email", header: "Email", cell: (invitation) => invitation.email },
    { id: "role", header: "Role", cell: (invitation) => ROLE_LABELS[invitation.role] },
    {
      id: "expires",
      header: "Expires",
      cell: (invitation) => (
        <span className="text-muted-foreground">{formatDate(invitation.expiresAt)}</span>
      ),
      className: "hidden md:table-cell",
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-24 text-right",
      cell: (invitation) =>
        manage && workspaceId ? (
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Revoke invitation for ${invitation.email}`}
              >
                Revoke
              </Button>
            }
            title="Revoke this invitation?"
            description={`The link sent to ${invitation.email} stops working.`}
            confirmLabel="Revoke"
            destructive
            onConfirm={() =>
              run(() => revokeInvitation(workspaceId, invitation.id), "Invitation revoked")
            }
          />
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1.5">
            <CardTitle className="text-base">Members</CardTitle>
            <CardDescription className="flex items-center gap-1">
              People with access to this workspace.
              <InfoTip label="About roles">
                Owners manage everything, admins manage people and integrations, editors build and
                send, viewers read.
              </InfoTip>
            </CardDescription>
          </div>
          {manage && workspaceId ? (
            <InviteMemberDialog workspaceId={workspaceId} assignableRoles={roles} />
          ) : null}
        </CardHeader>
        <CardContent>
          <DataTable
            columns={memberColumns}
            data={members.data?.items}
            getRowId={(member) => member.userId}
            isLoading={members.isLoading}
            error={members.error}
            onRetry={() => void members.mutate()}
            caption="Members"
            empty={<EmptyState icon={Users} title="No members" />}
            pagination={
              <ListPagination
                label="Members pagination"
                meta={members.data?.page}
                itemCount={members.data?.items.length ?? 0}
                onPageChange={setMemberPage}
              />
            }
          />
        </CardContent>
      </Card>
      {manage ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={invitationColumns}
              data={invitations.data?.items}
              getRowId={(invitation) => invitation.id}
              isLoading={invitations.isLoading}
              error={invitations.error}
              onRetry={() => void invitations.mutate()}
              caption="Pending invitations"
              empty={<p className="text-sm text-muted-foreground">No pending invitations.</p>}
              pagination={
                <ListPagination
                  label="Invitations pagination"
                  meta={invitations.data?.page}
                  itemCount={invitations.data?.items.length ?? 0}
                  onPageChange={setInvitationPage}
                />
              }
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
