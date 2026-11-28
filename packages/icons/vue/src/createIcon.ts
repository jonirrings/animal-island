import { h, type FunctionalComponent, type VNode } from 'vue';

import {
  BASE_STROKE_WIDTH,
  NAIVE_PALETTE,
  pickStrokeWidth,
  resolveStrokeWidth,
  safeDimension,
  scaleStrokeAttributes,
} from '@animal-island/icon-core';

import type { IconData, IconNode, IconProps } from './types';

/** 本地语义属性，不透传到 `<svg>`。 */
const LOCAL_KEYS = new Set([
  'size',
  'width',
  'height',
  'color',
  'fill',
  'strokeWidth',
  'stroke-width',
  'title',
  'class',
]);

const hasA11yProp = (props: Record<string, unknown>): boolean =>
  Object.entries(props).some(
    ([key, value]) => (key.startsWith('aria-') || key === 'role') && value != null,
  );

/** `alert-circle` -> `AlertCircleIcon`，与导出的组件名一致。 */
const toDisplayName = (name: string): string =>
  `${name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')}Icon`;

const renderNodes = (nodes: IconNode[], factor: number): VNode[] =>
  nodes.map(([tag, attributes, children]) =>
    h(
      tag,
      scaleStrokeAttributes(attributes, factor),
      Array.isArray(children) ? renderNodes(children, factor) : undefined,
    ),
  );

/**
 * 用图标数据创建一个 Vue 3 函数组件。
 *
 * Vue 的 SVG 属性用连字符写法（`stroke-width`），所以数据可以原样透传，
 * 不像 React 那样需要转成 camelCase。
 */
export function createIcon(icon: IconData): FunctionalComponent<IconProps> {
  const Icon: FunctionalComponent<IconProps> = (props, { slots }) => {
    const raw = props as unknown as Record<string, unknown>;
    const rest: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (!LOCAL_KEYS.has(key)) rest[key] = value;
    }

    const rawStroke = pickStrokeWidth(raw);
    const resolved = safeDimension(raw['size'] as number | string | null | undefined, 24);
    const factor = resolveStrokeWidth(rawStroke) / BASE_STROKE_WIDTH;
    const slotNodes = slots['default']?.() ?? [];
    const title = raw['title'] as string | undefined;
    const hasA11y = title != null || slotNodes.length > 0 || hasA11yProp(rest);

    return h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: icon.viewBox,
        width: safeDimension(raw['width'] as number | string | null | undefined, resolved),
        height: safeDimension(raw['height'] as number | string | null | undefined, resolved),
        ...icon.root,
        stroke: (raw['color'] as string | undefined) ?? NAIVE_PALETTE.ink,
        fill: (raw['fill'] as string | undefined) ?? 'none',
        'stroke-width': resolveStrokeWidth(rawStroke),
        role: title ? 'img' : undefined,
        ...(hasA11y ? {} : { 'aria-hidden': 'true' }),
        ...(raw['class'] ? { class: raw['class'] } : {}),
        ...rest,
      },
      [
        title != null ? h('title', null, String(title)) : null,
        ...renderNodes(icon.node, factor),
        ...slotNodes,
      ],
    );
  };

  Icon.displayName = toDisplayName(icon.name);

  return Icon;
}
