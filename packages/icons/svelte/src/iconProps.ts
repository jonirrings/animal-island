import {
  BASE_STROKE_WIDTH,
  NAIVE_PALETTE,
  pickStrokeWidth,
  resolveStrokeWidth,
  safeDimension,
} from '@animal-island/icon-core';
import type { IconData, IconProps } from './types';

/**
 * 把 props 与图标数据归一成 `<svg>` 的属性、标题，以及内部描边的缩放函数。
 *
 * 图标组件是**静态标记**（`tools/build-icons` 生成的），不走动态 `{#each}`；
 * 逻辑抽到这里，生成物与手写的 `Icon.svelte` 用的是同一份，不会出现
 * 静态版和动态版对 `size`/`strokeWidth` 解释不一致。
 */
export function resolveIconSvg(props: IconProps, icon: IconData, hasChildren = false) {
  const { size, width, height, color, fill, strokeWidth, title, class: className, ...rest } = props;
  // 'stroke-width' 被 IconProps 的 Omit 排掉了（它与 strokeWidth 是同一语义），
  // 但模板里仍可能写连字符形式，所以从 rest 里取。
  const kebabStrokeWidth = (props as Record<string, unknown>)['stroke-width'] as
    | number
    | string
    | undefined;
  // rest 里可能还留着连字符形式，不能让它覆盖下面算好的 stroke-width。
  const passthrough: Record<string, unknown> = { ...rest };
  delete passthrough['stroke-width'];
  const rawStroke = pickStrokeWidth({ strokeWidth, 'stroke-width': kebabStrokeWidth });
  const resolved = safeDimension(size, 24);
  const factor = resolveStrokeWidth(rawStroke) / BASE_STROKE_WIDTH;
  const hasA11y =
    title != null ||
    hasChildren ||
    Object.entries(rest).some(
      ([key, value]) => (key.startsWith('aria-') || key === 'role') && value != null,
    );

  /** 内部 `stroke-width` 按根描边等比缩放；`3.5` 是设计基准，不缩放。 */
  const scaleStroke = (value: string | undefined): string | undefined => {
    if (value == null) return undefined;
    if (factor === 1) return value;
    const designed = Number(value);
    if (!Number.isFinite(designed)) return value;
    return String(Math.round(designed * factor * 100) / 100);
  };

  return {
    title,
    factor,
    scaleStroke,
    svg: {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: icon.viewBox,
      width: safeDimension(width, resolved),
      height: safeDimension(height, resolved),
      ...icon.root,
      stroke: color ?? NAIVE_PALETTE.ink,
      fill: fill ?? 'none',
      'stroke-width': resolveStrokeWidth(rawStroke),
      role: title ? 'img' : undefined,
      'aria-hidden': hasA11y ? undefined : 'true',
      class: className,
      ...passthrough,
    } as Record<string, unknown>,
  };
}
