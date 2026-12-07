/**
 * Framework-agnostic icon logic shared by the four Animal Island icon packages.
 *
 * Nothing here imports a framework, and nothing here names an SVG attribute:
 * `strokeWidth` <-> `stroke-width` mapping belongs to each package's renderer.
 */

/** The stroke width every icon is drawn against. */
export const BASE_STROKE_WIDTH = 3.5;

/** The ten inks the icon set is drawn with. */
export const NAIVE_PALETTE = {
  ink: '#2A2A2A',
  navy: '#264653',
  orange: '#E76F51',
  yellow: '#E9C46A',
  pink: '#F4A6A4',
  green: '#588157',
  teal: '#2A9D8F',
  brown: '#8B5E3C',
  cream: '#FAEDCD',
  white: '#FFFFFF',
} as const;

export type PaletteColor = keyof typeof NAIVE_PALETTE;

/**
 * Normalizes `strokeWidth` to a usable number. Strings scale too (`"7"` equals `7`);
 * a non-finite or negative value falls back to the base width. `0` is valid and means
 * "no stroke".
 */
export function resolveStrokeWidth(strokeWidth?: number | string | null): number {
  // `Number('')` is 0, not NaN: an empty string would silently mean "no stroke".
  const raw = typeof strokeWidth === 'string' ? strokeWidth.trim() : strokeWidth;
  const n = typeof raw === 'string' ? Number(raw || NaN) : raw;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : BASE_STROKE_WIDTH;
}

/**
 * Turns `strokeWidth` into a scale relative to `BASE_STROKE_WIDTH` and returns a
 * function that scales a designed width.
 *
 * The root `<svg>` alone is not enough: a child element that carries its own
 * `stroke-width` no longer inherits, and most of this set does (1,483 nodes across
 * 740 of the 936 icons, counted from the generated data). Without this,
 * `<Icon strokeWidth={7} />` would thicken the outline while inner lines stay thin.
 *
 * The default 3.5 gives scale 1, so designed values pass through untouched.
 */
export function scaledStroke(strokeWidth?: number | string | null) {
  const scale = resolveStrokeWidth(strokeWidth) / BASE_STROKE_WIDTH;
  // Without rounding this emits values like 11.428571428571429.
  return (designed: number) => Math.round(designed * scale * 100) / 100;
}

/**
 * Normalizes a dimension. `NaN`, `Infinity`, negative numbers and blank strings fall
 * back to `fallback`; `0` is kept (a legitimate way to hide an icon); valid strings
 * pass through unchanged.
 */
export function safeDimension(
  value: number | string | null | undefined,
  fallback: number | string,
): number | string {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : fallback;
  return value.trim() === '' ? fallback : value;
}

/**
 * Reads `strokeWidth` from a props bag. Frameworks differ: JSX usually spells it
 * `strokeWidth`, Vue templates and raw SVG spell it `stroke-width`.
 */
export function pickStrokeWidth(
  props: Record<string, unknown>,
): number | string | null | undefined {
  return (props['strokeWidth'] ?? props['stroke-width']) as
    | number
    | string
    | null
    | undefined;
}

/**
 * Scales a node's own `stroke-width` by `factor`. Both spellings are handled, and
 * `factor === 1` returns the same object so the default output stays byte-identical.
 */
export function scaleStrokeAttributes(
  attributes: Record<string, string>,
  factor: number,
): Record<string, string> {
  if (factor === 1) return attributes;
  const next = { ...attributes };
  for (const key of ['stroke-width', 'strokeWidth']) {
    const value = next[key];
    if (value == null) continue;
    const designed = Number(value);
    if (Number.isFinite(designed)) {
      next[key] = String(Math.round(designed * factor * 100) / 100);
    }
  }
  return next;
}
