import { createElement, forwardRef, type ReactNode } from 'react';

import {
  BASE_STROKE_WIDTH,
  NAIVE_PALETTE,
  pickStrokeWidth,
  resolveStrokeWidth,
  safeDimension,
  scaleStrokeAttributes,
} from '@animal-island/icon-core';

import type { IconData, IconNode, IconProps } from './types';

/** SVG 在 React 里使用 camelCase 属性，如 `stroke-width` -> `strokeWidth`。 */
const toCamelCase = (key: string): string =>
  key.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());

const toReactAttributes = (attributes: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(attributes).map(([key, value]) => [toCamelCase(key), value]),
  );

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

const renderNodes = (
  nodes: IconNode[],
  factor: number,
  keyPrefix = 'icon',
): ReactNode[] =>
  nodes.map(([tag, attributes, children], index) => {
    const key = `${keyPrefix}-${index}`;
    return createElement(
      tag,
      { key, ...toReactAttributes(scaleStrokeAttributes(attributes, factor)) },
      Array.isArray(children) ? renderNodes(children, factor, key) : null,
    );
  });

/**
 * 用图标数据创建一个 React 组件。
 *
 * 和 lucide 一致：每个图标文件只保存数据，渲染逻辑集中在这里。
 * 区别在于根属性（viewBox / fill / stroke / stroke-width）由数据携带，
 * 因为 Animal Island 的图标是 48×48 的彩色插画，不是单色描边。
 */
export function createIcon(icon: IconData) {
  const Icon = forwardRef<SVGSVGElement, IconProps>(function IconComponent(
    { size, width, height, color, fill, strokeWidth, title, className, children, ...rest },
    ref,
  ) {
    const rawStroke = pickStrokeWidth({
      strokeWidth,
      'stroke-width': (rest as Record<string, unknown>)['stroke-width'],
    });
    const resolved = safeDimension(size, 24);
    const factor = resolveStrokeWidth(rawStroke) / BASE_STROKE_WIDTH;
    const hasA11y =
      title != null || children != null || hasA11yProp(rest as Record<string, unknown>);

    return createElement(
      'svg',
      {
        ref,
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: icon.viewBox,
        width: safeDimension(width, resolved),
        height: safeDimension(height, resolved),
        ...toReactAttributes(icon.root),
        stroke: color ?? NAIVE_PALETTE.ink,
        fill: fill ?? 'none',
        strokeWidth: resolveStrokeWidth(rawStroke),
        role: title ? 'img' : undefined,
        ...(hasA11y ? {} : { 'aria-hidden': 'true' }),
        className,
        ...rest,
      },
      [
        title != null ? createElement('title', { key: 'title' }, title) : null,
        ...renderNodes(icon.node, factor),
        children,
      ],
    );
  });

  Icon.displayName = toDisplayName(icon.name);

  return Icon;
}
