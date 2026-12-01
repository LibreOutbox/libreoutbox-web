"use client";

import { useRef, useState, type ReactNode } from "react";

import {
  parseStoredRatio,
  ratioFromKey,
  ratioFromPointer,
  type RatioBounds,
} from "@/lib/split-ratio";
import { cn } from "@/lib/utils";

type ResizableSplitProps = {
  start: ReactNode;
  end: ReactNode;
  /** Accessible name of the separator, for example "Resize editor and preview". */
  label: string;
  /** Remembers the ratio in this browser under this key. */
  storageKey?: string;
  defaultRatio?: number;
  bounds?: RatioBounds;
  className?: string;
};

const DEFAULT_BOUNDS: RatioBounds = { min: 0.25, max: 0.75 };

function readStored(key: string | undefined): string | null {
  if (!key) {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string | undefined, ratio: number) {
  if (!key) {
    return;
  }

  try {
    window.localStorage.setItem(key, ratio.toFixed(3));
  } catch {
    // Storage may be unavailable (private mode); the ratio then lasts for this visit only.
  }
}

/**
 * Two panes side by side with a draggable separator. The separator is a focusable `separator`
 * that the arrow keys, Home and End move as well. While dragging, the panes ignore the pointer so
 * iframes (email previews) do not swallow the drag.
 */
export function ResizableSplit({
  start,
  end,
  label,
  storageKey,
  defaultRatio = 0.5,
  bounds = DEFAULT_BOUNDS,
  className,
}: ResizableSplitProps) {
  const container = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(() =>
    parseStoredRatio(readStored(storageKey), defaultRatio, bounds),
  );
  const [dragging, setDragging] = useState(false);

  function update(next: number) {
    setRatio(next);
    store(storageKey, next);
  }

  function moveTo(clientX: number) {
    const rect = container.current?.getBoundingClientRect();

    if (rect) {
      update(ratioFromPointer(clientX, rect.left, rect.width, bounds));
    }
  }

  return (
    <div
      ref={container}
      className={cn("grid min-h-0 min-w-0", className)}
      style={{
        gridTemplateColumns: `minmax(0, ${String(ratio)}fr) auto minmax(0, ${String(1 - ratio)}fr)`,
      }}
    >
      <div
        className={cn(
          "flex min-h-0 min-w-0 flex-col",
          dragging && "pointer-events-none select-none",
        )}
      >
        {start}
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={label}
        aria-valuemin={Math.round(bounds.min * 100)}
        aria-valuemax={Math.round(bounds.max * 100)}
        aria-valuenow={Math.round(ratio * 100)}
        tabIndex={0}
        className="group flex w-3 cursor-col-resize touch-none items-stretch justify-center outline-none"
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
        }}
        onPointerMove={(event) => {
          if (dragging) {
            moveTo(event.clientX);
          }
        }}
        onPointerUp={(event) => {
          event.currentTarget.releasePointerCapture(event.pointerId);
          setDragging(false);
        }}
        onPointerCancel={() => {
          setDragging(false);
        }}
        onDoubleClick={() => {
          update(defaultRatio);
        }}
        onKeyDown={(event) => {
          const next = ratioFromKey(event.key, ratio, bounds);

          if (next !== null) {
            event.preventDefault();
            update(next);
          }
        }}
      >
        <span
          aria-hidden
          className={cn(
            "w-px bg-border transition-colors group-hover:w-0.5 group-hover:bg-ring group-focus-visible:w-0.5 group-focus-visible:bg-ring",
            dragging && "w-0.5 bg-ring",
          )}
        />
      </div>
      <div
        className={cn(
          "flex min-h-0 min-w-0 flex-col",
          dragging && "pointer-events-none select-none",
        )}
      >
        {end}
      </div>
    </div>
  );
}
