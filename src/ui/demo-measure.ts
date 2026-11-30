/**
 * Force a fresh layout measure after the demo canvas has its final size.
 *
 * The overlay measures on mount, on resize and through a ResizeObserver. In a headless
 * screenshot the first paint can land before the CSS grid has settled, so the demo calls
 * back into the same measurements by dispatching `resize` once after load.
 */
export function measureUi(win: Window, doc: Document): void {
  const fire = (): void => {
    win.dispatchEvent(new Event('resize'));
  };
  win.setTimeout(fire, 0);
  doc.fonts?.ready.then(fire).catch(() => undefined);
  win.setTimeout(fire, 300);
}
