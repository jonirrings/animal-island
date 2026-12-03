import { iconCycles } from '@animal-island/core';
import { For, Show, createEffect, createMemo, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type DividerType =
  | 'dashed-brown'
  | 'thin'
  | 'hairline'
  | 'wave-yellow'
  | 'squiggle'
  | 'ocean-wave';

export interface DividerProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  /** 分隔线类型（type 与 icon 二选一，icon 优先） */
  type?: DividerType;
  /** 是否播放海浪动画，仅 type="ocean-wave" 生效，默认 true */
  animated?: boolean;
  /** 图标节点；传入时渲染「图标 + 连接线」铺满整行 */
  icon?: JSX.Element;
  /** 图标占位宽度（px），用于计算循环节奏 */
  iconSize?: number;
  /** 相邻图标之间的连接线长度（px） */
  iconGap?: number;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Divider —— L0（tools/contracts/contracts/divider.ts）。
 *
 * 尺寸测量与波浪播放状态都在浏览器里做：SSR 首屏渲染 1 个循环，挂载后按容器宽度补齐。
 */
export function Divider(props: DividerProps): JSX.Element {
  const rest = omit(props, 'type', 'animated', 'icon', 'iconSize', 'iconGap', 'class');

  const [root, setRoot] = createSignal<HTMLDivElement | undefined>(undefined);
  const [cycles, setCycles] = createSignal(1);
  const [playing, setPlaying] = createSignal(false);

  const iconMode = createMemo(() => props.icon !== undefined && props.icon !== null);
  const iconSize = createMemo(() => props.iconSize ?? 24);
  const iconGap = createMemo(() => props.iconGap ?? 8);
  const animated = createMemo(() => props.animated !== false);
  const type = createMemo(() => props.type ?? 'dashed-brown');

  // Solid 2 的副作用分成 compute / apply 两段：依赖在 compute 里读，观测与清理放 apply。
  createEffect(
    () => [root(), iconMode(), iconSize(), iconGap()] as const,
    ([element, isIcon, size, gap]) => {
      if (!element || !isIcon) return;

      const update = () => setCycles(iconCycles(element.clientWidth, size, gap));
      update();
      if (typeof ResizeObserver === 'undefined') return;

      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    },
  );

  // 波浪只在视口内且页面可见时播放，避免后台或离屏装饰持续重绘。
  // 波浪只在视口内且页面可见时播放，避免后台或离屏装饰持续重绘。
  createEffect(
    () => [root(), iconMode(), type(), animated()] as const,
    ([element, isIcon, kind, isAnimated]) => {
      if (!element || isIcon || kind !== 'ocean-wave' || !isAnimated) {
        setPlaying(false);
        return;
      }

      let visible = typeof IntersectionObserver === 'undefined';
      const update = () => setPlaying(visible && !document.hidden);

      const observer =
        typeof IntersectionObserver === 'undefined'
          ? undefined
          : new IntersectionObserver(([entry]) => {
              visible = entry?.isIntersecting ?? false;
              update();
            });

      observer?.observe(element);
      document.addEventListener('visibilitychange', update);
      update();

      return () => {
        observer?.disconnect();
        document.removeEventListener('visibilitychange', update);
      };
    },
  );

  const rootClass = createMemo(() =>
    [
      'animal-divider',
      iconMode() ? 'animal-divider--icon' : `animal-divider--${type()}`,
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  return (
    <div
      {...rest}
      ref={setRoot}
      data-part="root"
      data-icon={iconMode() ? '' : undefined}
      class={rootClass()}
    >
      <Show
        when={iconMode()}
        fallback={
          <Show when={type() === 'ocean-wave'}>
            <span
              aria-hidden="true"
              data-part="wave"
              class="animal-divider__wave"
              style={{ '--animal-wave-play-state': playing() ? 'running' : 'paused' }}
            />
          </Show>
        }
      >
        <For each={Array.from({ length: cycles() }, (_, index) => index)}>
          {(index) => (
            <div class="animal-divider__icon-cycle" data-part="iconCycle">
              {props.icon}
              <Show when={index < cycles() - 1}>
                <span
                  class="animal-divider__icon-gap"
                  data-part="iconGap"
                  style={{ width: `${iconGap()}px` }}
                >
                  <span class="animal-divider__icon-line" data-part="iconLine" />
                </span>
              </Show>
            </div>
          )}
        </For>
      </Show>
    </div>
  );
}
