import { fitsSquare, toNumeric } from '@animal-island/core';
import { Show, createMemo } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type BadgeSize = 'small' | 'medium';

export type BadgeColor =
  | 'app-red'
  | 'app-pink'
  | 'app-orange'
  | 'app-yellow'
  | 'app-teal'
  | 'app-green'
  | 'app-blue'
  | 'purple'
  | 'lime-green'
  | 'yellow-green'
  | 'brown'
  | 'warm-peach-pink';

export interface BadgeProps {
  /** 展示的内容：数字 / 字符串，或任意节点 */
  count?: JSX.Element;
  /** 展示封顶的数字值，超过时显示为 `${overflowCount}+` */
  overflowCount?: number;
  /** 数值为 0 时是否展示 */
  showZero?: boolean;
  /** 不展示数字，只展示一个小圆点 */
  dot?: boolean;
  /** 尺寸，仅对数字角标生效（dot 尺寸固定） */
  size?: BadgeSize;
  /** 颜色，与 Card / Tag 调色板一致 */
  color?: BadgeColor;
  /** 角标的原生 tooltip；缺省时用未封顶的真实数值 */
  title?: string;
  /** 徽标包裹的元素；不传即为独立使用 */
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  style?: JSX.CSSProperties;
}

/**
 * Badge —— L0（tools/contracts/contracts/badge.ts）。
 *
 * 所有派生值放在 memo 里：Solid 2 禁止在组件函数体顶层直接读响应式值。
 * 类名顺序固定为 size → circle → color。
 */
export function Badge(props: BadgeProps): JSX.Element {
  const numeric = createMemo(() => toNumeric(props.count));
  // 封顶只对纯数字生效，100 → "99+"
  const displayCount = createMemo(() => {
    const limit = props.overflowCount ?? 99;
    const n = numeric();
    return n !== null && n > limit ? `${limit}+` : props.count;
  });
  const isZero = createMemo(() => {
    const value = displayCount();
    return value === 0 || value === '0';
  });
  const showAsDot = createMemo(() => Boolean(props.dot) && !isZero());
  // 空字符串（含纯空白）与 null / undefined 一样视为无内容
  const isEmpty = createMemo(() => {
    const value = props.count;
    return (
      value === undefined ||
      value === null ||
      (typeof value === 'string' && value.trim() === '')
    );
  });
  const isHidden = createMemo(
    () => !showAsDot() && (isEmpty() || (isZero() && !props.showZero)),
  );
  const isStandalone = createMemo(() => props.children === undefined || props.children === null);

  // 未显式传 title 时用真实数值：显示 99+，提示仍是 100
  const indicatorTitle = createMemo(() => {
    if (props.title !== undefined && props.title !== null) return props.title;
    if (showAsDot()) return undefined;
    const value = props.count;
    return typeof value === 'number' || typeof value === 'string' ? String(value) : undefined;
  });

  const rootClass = createMemo(() => ['animal-badge', props.class ?? ''].filter(Boolean).join(' '));

  const indicatorClass = createMemo(() =>
    [
      'animal-badge__indicator',
      `animal-badge--${props.size ?? 'medium'}`,
      fitsSquare(displayCount()) && 'animal-badge--circle',
      `animal-badge--color-${props.color ?? 'app-red'}`,
    ]
      .filter(Boolean)
      .join(' '),
  );

  return (
    <span
      class={rootClass()}
      style={props.style}
      data-part="root"
      data-standalone={isStandalone() ? '' : undefined}
    >
      {props.children}
      <Show when={!isHidden()}>
        <sup
          class={indicatorClass()}
          data-part="indicator"
          data-dot={showAsDot() ? '' : undefined}
          title={indicatorTitle()}
        >
          <Show when={!showAsDot()}>{displayCount()}</Show>
        </sup>
      </Show>
    </span>
  );
}
