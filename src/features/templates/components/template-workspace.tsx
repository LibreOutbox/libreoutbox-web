"use client";

import {
  ArrowLeft,
  BookOpen,
  History,
  PanelRight,
  RotateCw,
  Settings2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSaveShortcut } from "@/hooks/use-save-shortcut";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { useSession } from "@/lib/auth/use-session";
import { docsUrl, DOCS_PAGES } from "@/lib/docs";
import { isNullish } from "@/lib/nullish";

import { usePartials } from "../api/partials";
import { useTemplateVariables } from "../api/preview-context";
import { deleteTemplate, publishTemplate, TEMPLATES_PATH } from "../api/templates";
import type { Template, TemplateRevision } from "../api/types";
import { useEditorInsertion } from "../hooks/use-editor-insertion";
import { useHandlebarsExtensions } from "../hooks/use-handlebars-extensions";
import { useLivePreview } from "../hooks/use-live-preview";
import { usePreviewContextState } from "../hooks/use-preview-context";
import { useTemplateDraft, type SaveState } from "../hooks/use-template-draft";
import { isLayout } from "../lib/partials";
import { sampleDataFromVariables } from "../lib/sample-data";
import {
  expandSnippet,
  layoutInsertion,
  partialInsertion,
  variableInsertion,
  type Insertion,
} from "../lib/snippets";
import { toProblems, type TemplateProblem } from "../lib/template-problems";
import { buildVariableGroups } from "../lib/variable-tree";
import { COMPACT_QUERY, EditorWorkspaceLayout } from "./editor-workspace-layout";
import { EditorActionsMenu } from "./editor-actions-menu";
import { HelpersMenu } from "./helpers-menu";
import { LayoutsMenu } from "./layouts-menu";
import { PartialsMenu } from "./partials-menu";
import { PreviewDataPanel } from "./preview-data-panel";
import { PublishTemplateDialog } from "./publish-template-dialog";
import { SaveStatus } from "./save-status";
import { SendTestDialog } from "./send-test-dialog";
import { TemplateEditorPane, type EditorTab } from "./template-editor-pane";
import { TemplatePreviewPane } from "./template-preview-pane";
import { TemplateProblemsList } from "./template-problems-list";
import { TemplateRevisionsSheet } from "./template-revisions-sheet";
import { TemplateSettingsSheet } from "./template-settings-sheet";
import { TemplateStatusBadge } from "./template-status-badge";
import { VariablesMenu } from "./variables-menu";

type TemplateWorkspaceProps = {
  template: Template;
  onChange: (template: Template) => void;
  /** Reloads the template from the server (after a concurrent edit). */
  onReload: () => Promise<Template | undefined>;
};

type InsertTarget = "subject" | "preheader" | "html" | "text";

function problemsOf(state: SaveState): TemplateProblem[] {
  return state.kind === "invalid" ? state.problems : [];
}

function staleReasonOf(state: SaveState): string | null {
  switch (state.kind) {
    case "invalid":
      return "Showing the last valid version. Fix the problems to update the preview.";
    case "unavailable":
    case "error":
    case "conflict":
      return "Showing the last saved draft.";
    case "saved":
    case "pending":
    case "saving":
      return null;
  }
}

/**
 * The template editor: Handlebars-aware editors with toolbar menus for variables, helpers,
 * partials and layouts; autosaved drafts; a live server-rendered preview; and the preview data
 * (contact and sample data) stored for the template. Publishing is the primary action; revisions,
 * settings and deletion live in the overflow menu.
 */
export function TemplateWorkspace({ template, onChange, onReload }: TemplateWorkspaceProps) {
  const router = useRouter();
  const revalidate = useRevalidate();
  const { can } = usePermissions();
  const { data: me } = useSession();
  const canWrite = can("templates:write");
  const compact = useMediaQuery(COMPACT_QUERY);
  const { data: partialsPage } = usePartials();
  const partials = partialsPage?.items ?? [];
  const partialIds = new Map(partials.map((partial) => [partial.key, partial.id]));
  const layouts = partials.filter((partial) => isLayout(partial));
  const plainPartials = partials.filter((partial) => !isLayout(partial));
  const draftState = useTemplateDraft(template, {
    enabled: canWrite,
    onSaved: (saved) => {
      onChange(saved);
      void revalidate(TEMPLATES_PATH);
    },
  });
  const { saved, draft, update, state } = draftState;
  const context = usePreviewContextState(template.id, {
    canSave: canWrite,
    seed: () => sampleDataFromVariables(template.variables),
  });
  const variables = useTemplateVariables(template.id, context.contactId);
  const variableGroups = buildVariableGroups(
    variables.data?.variables ?? [],
    context.parsed.ok ? context.parsed.value : null,
  );
  // The saved draft's updatedAt changes with every stored save, so the preview follows it.
  const preview = useLivePreview(saved.id, saved.updatedAt, context.input);
  const [tab, setTab] = useState<EditorTab>("html");
  const [lastInput, setLastInput] = useState<"subject" | "preheader">("subject");
  const [sideOpen, setSideOpen] = useState(true);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [publishProblems, setPublishProblems] = useState<TemplateProblem[]>([]);
  const insertion = useEditorInsertion<InsertTarget>((target, value) => {
    update({ [target]: value });
  });
  const extensions = useHandlebarsExtensions({
    variables: [
      ...variableGroups.flatMap((group) => group.variables),
      ...(saved.variables ?? []).map((path) => ({ path })),
    ],
    partials,
  });
  const problems = problemsOf(state);
  const templateDocs = docsUrl(DOCS_PAGES.templates);

  useSaveShortcut(() => {
    void draftState.saveNow();
  });

  function insert(build: (selection: string) => Insertion) {
    insertion.insert(tab === "subject" ? lastInput : tab, build);
  }

  async function publish() {
    setPublishProblems([]);

    try {
      await draftState.saveNow();
      const published = await publishTemplate(saved.id);
      draftState.reset(published);
      onChange(published);
      await revalidate(TEMPLATES_PATH);
      toast.success(`Published revision ${String(published.publishedRevision ?? "")}`);
    } catch (error) {
      if (isApiError(error, "VALIDATION_FAILED")) {
        setPublishProblems(toProblems(error.fieldErrors));
      }

      toast.error(getErrorMessage(error));
      throw error;
    }
  }

  async function restore(revision: TemplateRevision) {
    update({
      category: revision.category,
      subject: revision.subject,
      preheader: revision.preheader ?? "",
      html: revision.html,
      text: revision.text ?? "",
    });
    toast.success(`Revision ${String(revision.revision)} restored into the draft`);
    await Promise.resolve();
  }

  async function remove() {
    try {
      await deleteTemplate(saved.id);
      await revalidate(TEMPLATES_PATH);
      toast.success("Template deleted");
      router.push("/templates");
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    }
  }

  const publishBlocked = draftState.dirty || state.kind === "invalid";
  const upToDate = !isNullish(saved.publishedRevision) && !saved.hasUnpublishedChanges;

  const toolbar = (
    <div role="toolbar" aria-label="Insert" className="flex flex-wrap items-center gap-1">
      <VariablesMenu
        groups={variableGroups}
        loading={variables.isLoading}
        truncated={variables.data?.truncated}
        disabled={!canWrite}
        onInsert={(variable) => {
          insert((selection) => variableInsertion(variable, selection));
        }}
      />
      <HelpersMenu
        disabled={!canWrite}
        onInsert={(helper) => {
          insert((selection) => expandSnippet(helper.snippet, selection));
        }}
      />
      <PartialsMenu
        partials={plainPartials}
        disabled={!canWrite}
        onInsert={(key) => {
          insert(() => partialInsertion(key));
        }}
      />
      <LayoutsMenu
        layouts={layouts}
        disabled={!canWrite}
        onInsert={(key) => {
          insert((selection) => layoutInsertion(key, selection));
        }}
      />
    </div>
  );

  const editor = (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {toolbar}
      <TemplateEditorPane
        tab={tab}
        onTabChange={setTab}
        draft={draft}
        onChange={update}
        problems={problems}
        readOnly={!canWrite}
        extensions={extensions}
        viewRef={insertion.viewRef}
        inputRef={insertion.inputRef}
        onInputFocus={setLastInput}
        footer={
          problems.length > 0 || publishProblems.length > 0 ? (
            <div className="max-h-48 shrink-0 space-y-2 overflow-y-auto">
              <TemplateProblemsList
                title="The draft has problems and was not saved"
                problems={problems}
                partialIds={partialIds}
              />
              <TemplateProblemsList
                title="Publishing failed"
                problems={publishProblems}
                partialIds={partialIds}
              />
            </div>
          ) : null
        }
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm">
            <Link href="/templates" aria-label="Back to templates">
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="flex min-w-0 flex-wrap items-center gap-2 text-lg font-semibold tracking-tight">
              <span className="truncate">{saved.name}</span>
              <TemplateStatusBadge template={saved} />
              <Badge variant="outline" className="max-sm:hidden">
                {saved.category === "MARKETING" ? "Marketing" : "Transactional"}
              </Badge>
            </h1>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="truncate font-mono">{saved.key}</span>
              {canWrite ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      tabIndex={0}
                      className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <SaveStatus state={state} />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    Drafts save as you type and are never sent until published. <Kbd>⌘S</Kbd> or{" "}
                    <Kbd>Ctrl+S</Kbd> saves now.
                  </TooltipContent>
                </Tooltip>
              ) : null}
            </div>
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
                  aria-label="Preview data"
                >
                  <PanelRight aria-hidden />
                </Toggle>
              </TooltipTrigger>
              <TooltipContent>Show or hide the preview data</TooltipContent>
            </Tooltip>
          ) : null}
          <SendTestDialog
            templateId={saved.id}
            input={context.input}
            defaultTo={me?.user.email ?? ""}
            disabled={!can("messages:send")}
            beforeSend={draftState.saveNow}
          />
          {can("templates:publish") ? (
            <PublishTemplateDialog
              template={saved}
              disabled={publishBlocked || upToDate}
              disabledReason={
                upToDate
                  ? "The published revision is up to date."
                  : "Fix the problems and let the draft save first."
              }
              onPublish={publish}
            />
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
            <DropdownMenuItem
              onSelect={() => {
                setSettingsOpen(true);
              }}
            >
              <Settings2 aria-hidden />
              Settings
            </DropdownMenuItem>
            {templateDocs ? (
              <DropdownMenuItem asChild>
                <a href={templateDocs} target="_blank" rel="noreferrer noopener">
                  <BookOpen aria-hidden />
                  Templates guide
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
                  Delete template
                </DropdownMenuItem>
              </>
            ) : null}
          </EditorActionsMenu>
        </div>
      </header>
      {state.kind === "conflict" ? (
        <Alert variant="destructive">
          <AlertTitle>Someone else changed this template</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            Your edits are kept here but were not saved.
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void onReload().then((latest) => {
                  if (latest) {
                    draftState.reset(latest);
                  }
                });
              }}
            >
              Discard mine and reload
            </Button>
            <Button size="sm" onClick={draftState.retry}>
              Save mine anyway
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {state.kind === "unavailable" || state.kind === "error" ? (
        <Alert>
          <AlertTitle>
            {state.kind === "unavailable"
              ? "The template renderer is unavailable"
              : "The draft could not be saved"}
          </AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            {state.kind === "error"
              ? getErrorMessage(state.error)
              : "Drafts are validated by the renderer before saving. Your edits stay here."}
            <Button size="sm" variant="outline" onClick={draftState.retry}>
              <RotateCw data-icon="inline-start" aria-hidden />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      <EditorWorkspaceLayout
        storageKey="template"
        editor={editor}
        preview={
          <TemplatePreviewPane
            state={preview.state}
            onRefresh={preview.refresh}
            staleReason={staleReasonOf(state)}
            partialIds={partialIds}
          />
        }
        side={
          <PreviewDataPanel
            context={context}
            canWrite={canWrite}
            editorHeight={compact ? "360px" : "100%"}
          />
        }
        sideLabel="Preview data"
        sideOpen={sideOpen}
      />
      <TemplateRevisionsSheet
        open={revisionsOpen}
        onOpenChange={setRevisionsOpen}
        templateId={saved.id}
        publishedRevision={saved.publishedRevision}
        draft={draft}
        canRestore={canWrite}
        onRestore={restore}
      />
      <TemplateSettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        template={saved}
        draft={draft}
        onChange={update}
        readOnly={!canWrite}
        nameError={problems.find((problem) => problem.field === "name")?.message}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this template?"
        description="Sequences, campaigns and API calls that use its key will fail to send. This cannot be undone."
        confirmLabel="Delete template"
        destructive
        onConfirm={remove}
      />
    </div>
  );
}
