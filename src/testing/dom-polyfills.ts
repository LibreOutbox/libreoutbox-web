/**
 * jsdom lacks a few browser APIs that Radix UI, React Flow, Recharts and CodeMirror use. These
 * minimal stand-ins only make the components mountable; layout-dependent behaviour is not tested.
 */
class ResizeObserverStub {
  observe() {
    // no layout in jsdom
  }

  unobserve() {
    // no layout in jsdom
  }

  disconnect() {
    // no layout in jsdom
  }
}

class DOMMatrixReadOnlyStub {
  m22: number;

  constructor(transform?: string) {
    const scale = /scale\(([\d.]+)\)/.exec(transform ?? "")?.[1];
    this.m22 = scale ? Number(scale) : 1;
  }
}

type Writable = Record<string, unknown>;

function define(target: object, name: string, value: unknown) {
  if ((target as Writable)[name] === undefined) {
    (target as Writable)[name] = value;
  }
}

export function installDomPolyfills() {
  define(globalThis, "ResizeObserver", ResizeObserverStub);
  define(globalThis, "DOMMatrixReadOnly", DOMMatrixReadOnlyStub);

  define(
    window,
    "matchMedia",
    (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );

  define(Element.prototype, "scrollIntoView", () => undefined);
  // CodeMirror measures text ranges.
  const emptyRect = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    toJSON: () => ({}),
  };
  define(Range.prototype, "getClientRects", () => ({
    length: 0,
    item: () => null,
    [Symbol.iterator]: [][Symbol.iterator],
  }));
  define(Range.prototype, "getBoundingClientRect", () => emptyRect);
  define(Element.prototype, "hasPointerCapture", () => false);
  define(Element.prototype, "releasePointerCapture", () => undefined);
  define(Element.prototype, "setPointerCapture", () => undefined);
}
