"use client";

import { ArrowLeft, BookOpen, History, PanelRight, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { CodeEditor } from "@/components/code-editor";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSaveShortcut } from "@/hooks/use-save-shortcut";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { docsUrl, DOCS_PAGES } from "@/lib/docs";

import { deletePartial, PARTIALS_PATH, updatePartial, usePartials } from "../api/partials";
import { usePreviewContext, useTemplateVariables } from "../api/preview-context";
import type { Partial } from "../api/types";
import { useEditorInsertion } from "../hooks/use-editor-insertion";
import { useHandlebarsExtensions } from "../hooks/use-handlebars-extensions";
import { useLivePreview } from "../hooks/use-live-preview";
import { isLayout, usageSnippet } from "../lib/partials";
import { partialNameSchema } from "../schemas/partial-schema";
import {
  expandSnippet,
  layoutInsertion,
  partialInsertion,
  variableInsertion,
} from "../lib/snippets";
import { diagnosticsFor, toProblems, type TemplateProblem } from "../lib/template-problems";
import { buildVariableGroups } from "../lib/variable-tree";
import { COMPACT_QUERY, EditorWorkspaceLayout } from "./editor-workspace-layout";
import { EditorActionsMenu } from "./editor-actions-menu";
import { HelpersMenu } from "./helpers-menu";
import { LayoutsMenu } from "./layouts-menu";
import { PartialDetailsPanel } from "./partial-details-panel";
import { PartialRevisionsSheet } from "./partial-revisions-sheet";
import { PartialsMenu } from "./partials-menu";
import { TemplatePreviewPane } from "./template-preview-pane";
import { TemplateProblemsList } from "./template-problems-list";
import { VariablesMenu } from "./variables-menu";

type PartialEditorProps = { partial: Partial; onChange: (partial: Partial) => void };

/**
 * Partial and layout editor, with the same toolbar as the template editor. Every save is an
 * immutable revision, so saving is explicit (button or Cmd/Ctrl+S). The preview renders a template
 * that uses the partial, with that template's preview data, and follows every saved revision.
 */
export function PartialEditor({ partial, onChange }: PartialEditorProps) {
  const router = useRouter();
  const revalidate = useRevalidate();
  const { can } = usePermissions();
  const canWrite = can("templates:write");
  const compact = useMediaQuery(COMPACT_QUERY);
  const [content, setContent] = useState(partial.content);
  const [name, setName] = useState(partial.name);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState(partial.description ?? "");
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState<TemplateProblem[]>([]);
  const [sideOpen, setSideOpen] = useState(true);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { data: partialsPage } = usePartials();
  const others = (partialsPage?.items ?? []).filter((item) => item.key !== partial.key);
  const partialIds = new Map((partialsPage?.items ?? []).map((item) => [item.key, item.id]));
  const usedBy = partial.usedBy ?? [];
  const templates = usedBy.filter((usage) => usage.kind === "TEMPLATE");
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(
    templates[0]?.id ?? null,
  );
  const previewContext = usePreviewContext(previewTemplateId);
  const preview = useLivePreview(
    previewTemplateId,
    String(partial.revision),
    previewContext.data
      ? { contactId: previewContext.data.contactId ?? null, data: previewContext.data.data }
      : null,
  );
  const variables = useTemplateVariables(previewTemplateId, null);
  const variableGroups = buildVariableGroups(variables.data?.variables ?? [], null);
  const insertion = useEditorInsertion<"content">((_target, value) => {
    setContent(value);
  });
  const extensions = useHandlebarsExtensions({
    variables: [
      ...variableGroups.flatMap((group) => group.variables),
      ...(partial.variables ?? []).map((path) => ({ path })),
    ],
    partials: others,
  });
  const dirty =
    content !== partial.content ||
    name !== partial.name ||
    description !== (partial.description ?? "");
  const layout = isLayout({ content });
  const partialDocs = docsUrl(layout ? DOCS_PAGES.layouts : DOCS_PAGES.partials);

  async function save() {
    if (!dirty || saving) {
      return;
    }

    const parsedName = partialNameSchema.safeParse(name);

    if (!parsedName.success) {
      setNameError(parsedName.error.issues[0]?.message);
      setSideOpen(true);

      return;
    }

    setSaving(true);
    setProblems([]);
    setNameError(undefined);

    try {
      const saved = await updatePartial(partial.id, {
        ...(content !== partial.content ? { content } : {}),
        ...(parsedName.data !== partial.name ? { name: parsedName.data } : {}),
        ...(description !== (partial.description ?? "") ? { description } : {}),
      });
      onChange(saved);
      await revalidate(PARTIALS_PATH);
      toast.success(`Saved revision ${String(saved.revision)}`);
    } catch (error) {
      if (isApiError(error, "VALIDATION_FAILED")) {
        const fieldProblems = toProblems(error.fieldErrors);
        setProblems(fieldProblems.filter((problem) => problem.field !== "name"));
        setNameError(fieldProblems.find((problem) => problem.field === "name")?.message);
      }

      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  useSaveShortcut(() => {
    void save();
  });

  async function remove() {
    try {
      await deletePartial(partial.id);
      await revalidate(PARTIALS_PATH);
      toast.success("Partial deleted");
      router.push("/templates?tab=partials");
    } catch (error) {
      toast.error(
        isApiError(error, "CONFLICT")
          ? "This partial is still used by templates or other partials. Remove it from them first."
          : getErrorMessage(error),
      );
      throw error;
    }
  }

  const editor = (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div role="toolbar" aria-label="Insert" className="flex flex-wrap items-center gap-1">
        <VariablesMenu
          groups={variableGroups}
          loading={variables.isLoading}
          truncated={variables.data?.truncated}
          disabled={!canWrite}
          onInsert={(variable) => {
            insertion.insert("content", (selection) => variableInsertion(variable, selection));
          }}
        />
        <HelpersMenu
          disabled={!canWrite}
          onInsert={(helper) => {
            insertion.insert("content", (selection) => expandSnippet(helper.snippet, selection));
          }}
        />
        <PartialsMenu
          partials={others.filter((item) => !isLayout(item))}
          disabled={!canWrite}
          onInsert={(key) => {
            insertion.insert("content", () => partialInsertion(key));
          }}
          onInsertContentSlot={() => {
            insertion.insert("content", () => partialInsertion("@partial-block"));
          }}
        />
        <LayoutsMenu
          layouts={others.filter((item) => isLayout(item))}
          disabled={!canWrite}
          onInsert={(key) => {
            insertion.insert("content", (selection) => layoutInsertion(key, selection));
          }}
        />
      </div>
      <div className="min-h-0 flex-1 max-lg:h-[60svh]">
        <CodeEditor
          language="html"
          label="Partial content"
          value={content}
          onChange={setContent}
          height="100%"
          readOnly={!canWrite}
          invalid={problems.length > 0}
          extensions={extensions}
          diagnostics={diagnosticsFor(problems, "content")}
          onReady={insertion.viewRef("content")}
        />
      </div>
      {problems.length > 0 ? (
        <div className="max-h-48 shrink-0 overflow-y-auto">
          <TemplateProblemsList
            title="The partial has problems and was not saved"
            problems={problems}
            partialIds={partialIds}
          />
        </div>
      ) : null}
    </div>
  );

  const previewPane = (
    <TemplatePreviewPane
      state={preview.state}
      onRefresh={preview.refresh}
      partialIds={partialIds}
      staleReason={dirty ? "Save a revision to see your changes in the preview." : null}
      controls={
        templates.length > 0 ? (
          <NativeSelect
            aria-label="Preview in template"
            value={previewTemplateId ?? ""}
            className="h-8 max-w-48"
            onChange={(event) => {
              setPreviewTemplateId(event.target.value || null);
            }}
          >
            {templates.map((template) => (
              <NativeSelectOption key={template.id} value={template.id}>
                {template.key}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : null
      }
      placeholder={
        templates.length === 0 ? (
          <p className="flex min-h-[320px] flex-1 items-center justify-center rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            Use this {layout ? "layout" : "partial"} in a template to preview it here with the
            template&apos;s preview data.
          </p>
        ) : undefined
      }
    />
  );

  return (
    <div className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm">
            <Link href="/templates?tab=partials" aria-label="Back to partials and layouts">
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="flex min-w-0 flex-wrap items-center gap-2 text-lg font-semibold tracking-tight">
              <span className="truncate">{partial.name}</span>
              {layout ? (
                <StatusBadge status="LAYOUT" tone="brand" label="Layout" />
              ) : (
                <StatusBadge status="PARTIAL" tone="neutral" label="Partial" />
              )}
            </h1>
            <p className="text-xs text-muted-foreground">
              <code>{partial.key}</code> · Revision {partial.revision}
              {dirty ? " · unsaved changes" : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 max-sm:w-full">
          {!compact ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Toggle
                  variant="outline"
                  size="sm"
                  pressed={sideOpen}
                  onPressedChange={setSideOpen}
                  aria-label="Details"
                >
                  <PanelRight aria-hidden />
                </Toggle>
              </TooltipTrigger>
              <TooltipContent>Show or hide the details</TooltipContent>
            </Tooltip>
          ) : null}
          {canWrite ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button type="button" onClick={() => void save()} disabled={!dirty || saving}>
                    {saving ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <Save data-icon="inline-start" aria-hidden />
                    )}
                    Save revision
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Every save is a new revision. <Kbd>⌘S</Kbd> or <Kbd>Ctrl+S</Kbd>
              </TooltipContent>
            </Tooltip>
          ) : null}
          <EditorActionsMenu>
            <DropdownMenuItem
              onSelect={() => {
                setRevisionsOpen(true);
              }}
            >
              <History aria-hidden />
              Revision history
            </DropdownMenuItem>
            {partialDocs ? (
              <DropdownMenuItem asChild>
                <a href={partialDocs} target="_blank" rel="noreferrer noopener">
                  <BookOpen aria-hidden />
                  {layout ? "Layouts guide" : "Partials guide"}
                </a>
              </DropdownMenuItem>
            ) : null}
            {canWrite ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => {
                    setDeleteOpen(true);
                  }}
                >
                  <Trash2 aria-hidden />
                  Delete partial
                </DropdownMenuItem>
              </>
            ) : null}
          </EditorActionsMenu>
        </div>
      </header>
      <EditorWorkspaceLayout
        storageKey="partial"
        editor={editor}
        preview={previewPane}
        side={
          <PartialDetailsPanel
            partialKey={partial.key}
            name={name}
            onNameChange={(value) => {
              setName(value);
              setNameError(undefined);
            }}
            nameError={nameError}
            description={description}
            onDescriptionChange={setDescription}
            readOnly={!canWrite}
            usage={usageSnippet({ key: partial.key, content })}
            usedBy={usedBy}
            canRepublish={can("templates:publish")}
          />
        }
        sideLabel="Details"
        sideOpen={sideOpen}
      />
      <PartialRevisionsSheet
        open={revisionsOpen}
        onOpenChange={setRevisionsOpen}
        partialId={partial.id}
        partialName={partial.name}
        currentRevision={partial.revision}
        content={content}
        canRestore={canWrite}
        onRestore={setContent}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this partial?"
        description="Only possible when no template draft or partial uses it. Published template revisions keep their pinned copy. This cannot be undone."
        confirmLabel="Delete partial"
        destructive
        onConfirm={remove}
      />
    </div>
  );
}
