import { For, type Component } from 'solid-js';
import { Dynamic } from '@solidjs/web';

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
  'children',
]);

const hasA11yProp = (props: Record<string, unknown>): boolean =>
  Object.entries(props).some(
    ([key, value]) => (key.startsWith('aria-') || key === 'role') && value != null,
  );

const restOf = (props: Record<string, unknown>): Record<string, unknown> => {
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (!LOCAL_KEYS.has(key)) rest[key] = value;
  }
  return rest;
};

/** 递归渲染节点树。`Dynamic` 用来渲染 `g` / `path` 这类动态标签。 */
const IconNodes: Component<{ nodes: IconNode[]; factor: number }> = (props) => (
  <For each={props.nodes}>
    {([tag, attributes, children]) => (
      <Dynamic component={tag} {...scaleStrokeAttributes(attributes, props.factor)}>
        {Array.isArray(children) ? (
          <IconNodes nodes={children} factor={props.factor} />
        ) : undefined}
      </Dynamic>
    )}
  </For>
);

/**
 * 用图标数据创建一个 Solid 2 组件。
 *
 * Solid 2 的 JSX 类型来自 `@solidjs/web`，属性按 DOM 原样 `setAttribute`，
 * 所以和 Vue 一样保持连字符写法。
 */
export function createIcon(icon: IconData): Component<IconProps> {
  const Icon: Component<IconProps> = (props) => {
    const raw = props as unknown as Record<string, unknown>;
    const rawStroke = pickStrokeWidth(raw);
    const resolved = safeDimension(raw['size'] as number | string | null | undefined, 24);
    const factor = resolveStrokeWidth(rawStroke) / BASE_STROKE_WIDTH;
    const rest = restOf(raw);
    const title = raw['title'] as string | undefined;
    const hasA11y = title != null || props.children != null || hasA11yProp(rest);

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={icon.viewBox}
        width={safeDimension(raw['width'] as number | string | null | undefined, resolved)}
        height={safeDimension(raw['height'] as number | string | null | undefined, resolved)}
        {...icon.root}
        {...{
          stroke: (raw['color'] as string | undefined) ?? NAIVE_PALETTE.ink,
          fill: (raw['fill'] as string | undefined) ?? 'none',
          'stroke-width': resolveStrokeWidth(rawStroke),
          role: title ? 'img' : undefined,
        }}
        aria-hidden={hasA11y ? undefined : 'true'}
        class={props.class}
        {...rest}
      >
        {title != null ? <title>{title}</title> : undefined}
        <IconNodes nodes={icon.node} factor={factor} />
        {props.children}
      </svg>
    );
  };

  return Icon;
}
