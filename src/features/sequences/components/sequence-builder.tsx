"use client";

import "@xyflow/react/dist/style.css";

import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type EdgeChangeset,
  type NodeChangeset,
} from "@xyflow/react";
import { useTheme } from "next-themes";
import { useEffect, useState, type DragEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";

import {
  changeSequenceState,
  updateSequence,
  validateSequenceOnServer,
  SEQUENCES_PATH,
  type Sequence,
} from "../api/sequences";
import { fromApiDefinition } from "../lib/api-definition";
import { autoLayout } from "../lib/auto-layout";
import {
  BRANCH_LABELS,
  branchesOf,
  createStepConfig,
  STEP_TYPES,
  uniqueStepKey,
  type StepConfig,
  type StepType,
  type Trigger,
} from "../lib/definition";
import {
  connect,
  definitionToGraph,
  graphToDefinition,
  isStepNode,
  renameStep,
  TRIGGER_HANDLE,
  TRIGGER_NODE_ID,
  type StepNode,
  type SequenceEdge,
  type SequenceNode,
  type SequenceSettings,
} from "../lib/graph";
import { STEP_DRAG_TYPE } from "../lib/step-catalog";
import { appendSlot } from "../lib/step-order";
import {
  fromServerErrors,
  hasErrors,
  validateDefinition,
  type ValidationIssue,
} from "../lib/validation";
import { BuilderContext } from "./builder-context";
import { BuilderToolbar } from "./builder-toolbar";
import { BranchFields } from "./inspector/branch-fields";
import { StepInspector } from "./inspector/step-inspector";
import { TriggerForm } from "./inspector/trigger-form";
import { SequenceSettingsForm, type SequenceMeta } from "./inspector/sequence-settings-form";
import { NODE_TYPES } from "./nodes/node-types";
import { StepPalette } from "./step-palette";
import { ValidationPanel } from "./validation-panel";
import { SequenceStepList } from "./sequence-step-list";

type Busy = "save" | "validate" | "publish" | "pause" | "resume" | null;

type SequenceBuilderProps = { sequence: Sequence; onSequenceChange: (sequence: Sequence) => void };

/**
 * Visual sequence builder: palette, React Flow canvas, inspector and validation. On phones the
 * canvas is replaced by a vertical step list whose entries open the inspector in a sheet.
 */
/** A short sequence fits without being blown up to fill the canvas. */
const FIT_VIEW_OPTIONS = { padding: 0.2, maxZoom: 1 };

export function SequenceBuilder(props: SequenceBuilderProps) {
  return (
    <ReactFlowProvider>
      <BuilderCanvas {...props} />
    </ReactFlowProvider>
  );
}

function initialMeta(sequence: Sequence, settings: SequenceSettings): SequenceMeta {
  return {
    name: sequence.name,
    description: sequence.description ?? "",
    reentry: settings.reentry,
    maxLifetime: settings.maxLifetime ?? "",
  };
}

function groupIssues(issues: readonly ValidationIssue[]) {
  const byStep = new Map<string, ValidationIssue[]>();

  for (const issue of issues) {
    if (issue.stepKey) {
      byStep.set(issue.stepKey, [...(byStep.get(issue.stepKey) ?? []), issue]);
    }
  }

  return byStep;
}

function BuilderCanvas({ sequence, onSequenceChange }: SequenceBuilderProps) {
  const [initial] = useState(() => {
    const initialDefinition = fromApiDefinition(sequence.definition);
    const graph = definitionToGraph(initialDefinition);
    const needsLayout = graph.nodes.some((node) => !initialDefinition.layout?.[node.id]);

    return needsLayout ? { ...graph, nodes: autoLayout(graph.nodes, graph.edges) } : graph;
  });
  const [nodes, setNodes] = useState<SequenceNode[]>(initial.nodes);
  const [edges, setEdges] = useState<SequenceEdge[]>(initial.edges);
  const [meta, setMeta] = useState<SequenceMeta>(() => initialMeta(sequence, initial.settings));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [serverIssues, setServerIssues] = useState<ValidationIssue[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const isMobile = useIsMobile();
  const { screenToFlowPosition, fitView } = useReactFlow();
  const { resolvedTheme } = useTheme();
  const { can } = usePermissions();
  const revalidate = useRevalidate();
  const canWrite = can("sequences:write");
  const canPublish = can("sequences:publish");

  const settings: SequenceSettings = {
    reentry: meta.reentry,
    maxLifetime: meta.maxLifetime.trim() || null,
  };
  const definition = graphToDefinition({ nodes, edges, settings });
  const issues = validateDefinition(definition);
  const errorCount = issues.filter((issue) => issue.severity === "error").length;
  const allIssues = [...issues, ...(serverIssues ?? [])];
  const contextValue = {
    issuesByStep: groupIssues(allIssues),
    triggerIssues: allIssues.filter(
      (issue) => issue.path.startsWith("trigger") || issue.path === "start",
    ),
  };
  const selectedNode = nodes.find((node) => node.id === selectedId) ?? null;
  const stepKeys = nodes.filter(isStepNode).map((node) => node.id);

  useEffect(() => {
    if (!dirty) {
      return undefined;
    }

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);

    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);

  function markDirty() {
    setDirty(true);
    setServerIssues(null);
  }

  function onNodesChange(changeset: NodeChangeset<SequenceNode>) {
    const changes = changeset.toArray();
    setNodes((current) => changeset.applyTo(current));

    if (
      changes.some(
        (change) => change.type === "remove" || (change.type === "position" && !change.dragging),
      )
    ) {
      markDirty();
    }

    const removed = changes.find((change) => change.type === "remove");

    if (removed && removed.id === selectedId) {
      setSelectedId(null);
    }
  }

  function onEdgesChange(changeset: EdgeChangeset<SequenceEdge>) {
    const changes = changeset.toArray();
    setEdges((current) => changeset.applyTo(current));

    if (changes.some((change) => change.type === "remove")) {
      markDirty();
    }
  }

  function onConnect(connection: Connection) {
    if (!connection.sourceHandle) {
      return;
    }

    setEdges((current) =>
      connect(current, connection.source, connection.sourceHandle ?? "", connection.target),
    );
    markDirty();
  }

  /**
   * Adds a step. `attach` connects it where the step list would (see `appendSlot`); `relayout` then
   * lays the graph out again, so a step inserted from the palette never lands on another one.
   */
  function addStep(
    type: StepType,
    position?: { x: number; y: number },
    attach = false,
    relayout = false,
  ) {
    const key = uniqueStepKey(type, stepKeys);
    const slot = attach ? appendSlot(definition) : null;
    const fallback = { x: 40 + (stepKeys.length % 4) * 40, y: 200 + stepKeys.length * 40 };
    const node: StepNode = {
      id: key,
      type,
      position: position ?? fallback,
      data: { kind: "step", key, step: createStepConfig(type) },
    };
    let nextEdges = edges;

    if (slot) {
      nextEdges = connect(edges, slot.source, slot.handle, key);
      const continueWith = branchesOf(type)[0];

      if (slot.before && continueWith) {
        nextEdges = connect(nextEdges, key, continueWith, slot.before);
      }

      setEdges(nextEdges);
    }

    setNodes((current) => {
      const next = [
        ...current.map((existing) => ({ ...existing, selected: false })),
        { ...node, selected: true },
      ];

      return relayout ? autoLayout(next, nextEdges) : next;
    });

    if (relayout) {
      window.requestAnimationFrame(() => {
        void fitView(FIT_VIEW_OPTIONS);
      });
    }

    setSelectedId(key);
    markDirty();
  }

  /** Points a branch (or the trigger's start) at a step, or ends the run when `target` is null. */
  function setBranch(source: string, handle: string, target: string | null) {
    setEdges((current) =>
      target
        ? connect(current, source, handle, target)
        : current.filter((edge) => !(edge.source === source && edge.sourceHandle === handle)),
    );
    markDirty();
  }

  function branchTarget(source: string, handle: string) {
    return (
      edges.find((edge) => edge.source === source && edge.sourceHandle === handle)?.target ?? null
    );
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    const type = event.dataTransfer.getData(STEP_DRAG_TYPE);

    if ((STEP_TYPES as readonly string[]).includes(type) && canWrite) {
      addStep(type as StepType, screenToFlowPosition({ x: event.clientX, y: event.clientY }));
    }
  }

  function updateStep(id: string, step: StepConfig) {
    setNodes((current) =>
      current.map((node) =>
        node.id === id && isStepNode(node) ? { ...node, data: { ...node.data, step } } : node,
      ),
    );
    markDirty();
  }

  function updateTrigger(trigger: Trigger) {
    setNodes((current) =>
      current.map((node) =>
        node.id === TRIGGER_NODE_ID
          ? ({ ...node, data: { kind: "trigger", trigger } } as SequenceNode)
          : node,
      ),
    );
    markDirty();
  }

  function rename(from: string, to: string) {
    const renamed = renameStep({ nodes, edges }, from, to);
    setNodes(renamed.nodes);
    setEdges(renamed.edges);
    setSelectedId(to);
    markDirty();
  }

  function deleteStep(id: string) {
    setNodes((current) => current.filter((node) => node.id !== id));
    setEdges((current) => current.filter((edge) => edge.source !== id && edge.target !== id));
    setSelectedId(null);
    markDirty();
  }

  function layout() {
    setNodes((current) => autoLayout(current, edges));
    markDirty();
    window.requestAnimationFrame(() => {
      void fitView(FIT_VIEW_OPTIONS);
    });
  }

  function select(id: string) {
    setSelectedId(id);
    setNodes((current) => current.map((node) => ({ ...node, selected: node.id === id })));
  }

  async function run<T>(
    kind: Exclude<Busy, null>,
    action: () => Promise<T>,
  ): Promise<T | undefined> {
    setBusy(kind);

    try {
      return await action();
    } catch (error) {
      if (isApiError(error, "VALIDATION_FAILED") && error.fieldErrors.length > 0) {
        setServerIssues(
          fromServerErrors(
            error.fieldErrors.map((fieldError) => ({
              path: fieldError.field,
              message: fieldError.message,
            })),
          ),
        );
        toast.error("The server rejected the sequence. See the problems panel.");
      } else {
        toast.error(getErrorMessage(error));
      }

      return undefined;
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    const saved = await run("save", () =>
      updateSequence(sequence.id, {
        name: meta.name.trim() || sequence.name,
        description: meta.description.trim() || null,
        definition,
      }),
    );

    if (saved) {
      setDirty(false);
      onSequenceChange(saved);
      await revalidate(SEQUENCES_PATH);
      toast.success("Draft saved");
    }
  }

  async function validateOnServer() {
    const result = await run("validate", () => validateSequenceOnServer(definition));

    if (result) {
      setServerIssues(fromServerErrors(result.errors));
      toast[result.valid ? "success" : "error"](
        result.valid ? "The server accepts this sequence" : "The server found problems",
      );
    }
  }

  async function transition(action: "publish" | "pause" | "resume") {
    const updated = await run(action, () => changeSequenceState(sequence.id, action));

    if (updated) {
      onSequenceChange(updated);
      await revalidate(SEQUENCES_PATH);
      toast.success(
        action === "publish"
          ? `Published v${String(updated.publishedVersion ?? "")}`
          : action === "pause"
            ? "Sequence paused"
            : "Sequence resumed",
      );
    }
  }

  const otherStepKeys = (key: string) => stepKeys.filter((candidate) => candidate !== key);

  const editor =
    selectedNode && isStepNode(selectedNode) ? (
      <StepInspector
        key={selectedNode.id}
        stepKey={selectedNode.id}
        config={selectedNode.data.step}
        otherKeys={otherStepKeys(selectedNode.id)}
        issues={contextValue.issuesByStep.get(selectedNode.id) ?? []}
        readOnly={!canWrite}
        onChange={(step) => {
          updateStep(selectedNode.id, step);
        }}
        onRename={(key) => {
          rename(selectedNode.id, key);
        }}
        onDelete={() => {
          deleteStep(selectedNode.id);
        }}
        onClose={() => {
          setSelectedId(null);
        }}
      >
        <BranchFields
          legend="Continue with"
          branches={branchesOf(selectedNode.data.step.type).map((branch) => ({
            handle: branch,
            label: BRANCH_LABELS[branch],
            target: branchTarget(selectedNode.id, branch),
          }))}
          targets={otherStepKeys(selectedNode.id)}
          emptyLabel="End the run"
          onChange={(handle, target) => {
            setBranch(selectedNode.id, handle, target);
          }}
        />
      </StepInspector>
    ) : selectedNode ? (
      <section aria-label="Edit trigger" className="space-y-3">
        <h2 className="text-sm font-semibold">Trigger</h2>
        <fieldset disabled={!canWrite} className="space-y-4">
          <TriggerForm trigger={definition.trigger} onChange={updateTrigger} />
          <BranchFields
            legend="Start"
            branches={[{ handle: TRIGGER_HANDLE, label: "First step", target: definition.start }]}
            targets={stepKeys}
            emptyLabel="Not connected"
            onChange={(handle, target) => {
              setBranch(TRIGGER_NODE_ID, handle, target);
            }}
          />
        </fieldset>
      </section>
    ) : null;

  const settingsForm = (
    <section aria-label="Sequence settings" className="space-y-3">
      <h2 className="text-sm font-semibold">Sequence settings</h2>
      <fieldset disabled={!canWrite}>
        <SequenceSettingsForm
          value={meta}
          start={definition.start}
          onChange={(next) => {
            setMeta(next);
            markDirty();
          }}
        />
      </fieldset>
    </section>
  );

  const problems = (
    <div>
      <h2 className="mb-2 text-sm font-semibold">Problems</h2>
      <ValidationPanel issues={issues} serverIssues={serverIssues} onSelect={select} />
      {hasErrors(issues) && canPublish ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Fix these to save the draft. An unpublished template or archived audience blocks only
          publishing.
        </p>
      ) : null}
    </div>
  );

  const toolbar = (
    <BuilderToolbar
      sequence={sequence}
      name={meta.name}
      dirty={dirty}
      errorCount={errorCount}
      busy={busy}
      canWrite={canWrite}
      canPublish={canPublish}
      onAutoLayout={isMobile ? undefined : layout}
      onValidate={() => void validateOnServer()}
      onSave={() => void save()}
      onPublish={() => void transition("publish")}
      onPause={() => void transition("pause")}
      onResume={() => void transition("resume")}
    />
  );

  if (isMobile) {
    const sheetOpen = selectedNode !== null || settingsOpen;

    return (
      <BuilderContext.Provider value={contextValue}>
        <div className="space-y-4">
          {toolbar}
          <SequenceStepList
            definition={definition}
            issuesByStep={contextValue.issuesByStep}
            triggerIssues={contextValue.triggerIssues}
            canWrite={canWrite}
            onEdit={select}
            onEditSettings={() => {
              setSettingsOpen(true);
            }}
            onAdd={(type) => {
              addStep(type, undefined, true);
            }}
          />
          <section aria-label="Problems" className="rounded-lg border p-3">
            {problems}
          </section>
        </div>
        <Sheet
          open={sheetOpen}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedId(null);
              setSettingsOpen(false);
            }
          }}
        >
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="max-h-[90dvh] gap-0 overflow-y-auto rounded-t-xl"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>
                {selectedNode && isStepNode(selectedNode)
                  ? `Edit step ${selectedNode.id}`
                  : selectedNode
                    ? "Edit trigger"
                    : "Sequence settings"}
              </SheetTitle>
            </SheetHeader>
            <div className="p-4">{editor ?? settingsForm}</div>
            <SheetFooter className="sticky bottom-0 border-t bg-popover">
              <Button
                onClick={() => {
                  setSelectedId(null);
                  setSettingsOpen(false);
                }}
              >
                Done
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </BuilderContext.Provider>
    );
  }

  return (
    <BuilderContext.Provider value={contextValue}>
      <div className="flex h-[calc(100svh-6.5rem)] min-h-[560px] flex-col gap-3">
        {toolbar}
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[13rem_minmax(0,1fr)_20rem]">
          <aside className="max-h-48 overflow-y-auto lg:max-h-none">
            <StepPalette
              onAdd={(type) => {
                addStep(type, undefined, true, true);
              }}
              disabled={!canWrite}
            />
          </aside>
          <div
            className="relative min-h-[420px] overflow-hidden rounded-lg border bg-canvas"
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
            }}
            onDrop={onDrop}
          >
            <ReactFlow<SequenceNode, SequenceEdge>
              nodes={nodes}
              edges={edges}
              nodeTypes={NODE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_event, node) => {
                setSelectedId(node.id);
              }}
              onPaneClick={() => {
                setSelectedId(null);
              }}
              nodesDraggable={canWrite}
              nodesConnectable={canWrite}
              edgesReconnectable={false}
              deleteKeyCode={canWrite ? ["Backspace", "Delete"] : null}
              forceColorMode={resolvedTheme === "dark" ? "dark" : "light"}
              defaultEdgeOptions={{ type: "smoothstep" }}
              fitView
              fitViewOptions={FIT_VIEW_OPTIONS}
              proOptions={{ hideAttribution: false }}
              aria-label="Sequence canvas"
            >
              <Background gap={16} />
              <Controls showInteractive={false} />
              <MiniMap pannable zoomable className="!hidden 2xl:!block" />
            </ReactFlow>
          </div>
          <aside className="space-y-4 overflow-y-auto rounded-lg border p-3" aria-label="Inspector">
            {editor ?? (
              <>
                {settingsForm}
                <p className="text-xs text-muted-foreground">
                  Select a step or the trigger to edit it.
                </p>
              </>
            )}
            <div className="border-t pt-3">{problems}</div>
          </aside>
        </div>
      </div>
    </BuilderContext.Provider>
  );
}
