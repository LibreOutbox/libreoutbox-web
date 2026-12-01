/**
 * Emulates a phone for components that branch on media queries (`useIsMobile`, the coarse-pointer
 * check of InfoTip): `max-width` and `pointer: coarse` queries match, everything else does not.
 */
export function stubPhoneViewport() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("max-width") || query.includes("pointer: coarse"),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })),
  );
}
