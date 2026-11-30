/**
 * Small DOM helpers for the overlay.
 *
 * Every node is created with `document.createElement` and filled with `textContent`.
 * The overlay never assigns snapshot strings to `innerHTML`.
 */

/** Create an element in `doc` with an optional class name and text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Remove every child of `node`. */
export function clearNode(node: Element): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/** Set text only when it changed, to avoid needless layout work. */
export function setText(node: Element, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/** Format a 1-based tier as a roman numeral. */
export function roman(value: number): string {
  switch (value) {
    case 1:
      return 'I';
    case 2:
      return 'II';
    case 3:
      return 'III';
    default:
      return String(value);
  }
}

/** Round to one decimal place and drop a trailing `.0`. */
export function oneDecimal(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
