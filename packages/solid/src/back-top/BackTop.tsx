import { getScrollTop, scrollToTop, type ScrollTarget } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { RocketIcon } from '@animal-island/solid-icons';
import { createEffect, createSignal, omit, onCleanup } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export interface BackTopProps
  extends Omit<
    JSX.ButtonHTMLAttributes<HTMLButtonElement>,
    'class' | 'children' | 'onClick' | 'type'
  > {
  /** 滚动容器，缺省为 window */
  target?: () => ScrollTarget;
  /** 滚动超过多少像素后显示，默认 400 */
  visibilityHeight?: number;
  /** 滚动回顶部的动画时长（ms），<= 0 表示直接跳转 */
  duration?: number;
  /** 点击后的回调 */
  onClick?: (event: MouseEvent) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['back-top']>;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * BackTop —— L1（tools/contracts/contracts/back-top.ts）。
 *
 * 只订阅目标容器的 scroll 事件判断可见性；滚动本身交给 core 的 scrollToTop，
 * 并把返回的取消函数存起来，卸载或重复点击时先停掉上一段动画。
 *
 * SSR 首屏按隐藏输出（visible 初值 false），挂载后才读取真实滚动位置。
 * Solid 2 的 `createEffect` 在服务端仍会执行 compute 阶段，所以 compute 里先判断
 * `window` 是否存在；apply 阶段（读滚动位置、绑定监听）只在客户端运行。
 */
export function BackTop(props: BackTopProps): JSX.Element {
  const rest = omit(
    props,
    'target',
    'visibilityHeight',
    'duration',
    'onClick',
    'messages',
    'class',
  );
  const text = useScopedMessages('back-top', () => props.messages);

  const [visible, setVisible] = createSignal(false);
  let cancelScroll: (() => void) | null = null;

  /** target 是回调，每次取值都拿最新结果，缺省回落到 window。 */
  const resolveTarget = (): ScrollTarget => props.target?.() ?? window;

  // 可见性跟随 target / visibilityHeight：变化时重新订阅并立即同步一次。
  // compute 在服务端也会执行，因此这里不能碰 window / target。
  createEffect(
    () => {
      if (typeof window === 'undefined') return undefined;
      return [resolveTarget(), props.visibilityHeight ?? 400] as const;
    },
    (current) => {
      if (!current) return;
      const [element, threshold] = current;

      const sync = () => setVisible(getScrollTop(element) > threshold);

      sync();
      element.addEventListener('scroll', sync, { passive: true });
      return () => element.removeEventListener('scroll', sync);
    },
  );

  onCleanup(() => cancelScroll?.());

  const handleClick = (event: MouseEvent) => {
    cancelScroll?.();
    cancelScroll = scrollToTop(resolveTarget(), { duration: props.duration ?? 300 });
    props.onClick?.(event);
  };

  return (
    <button
      {...rest}
      data-part="root"
      data-visible={visible() ? '' : undefined}
      type="button"
      aria-label={text().ariaLabel}
      class={['animal-back-top', props.class].filter(Boolean).join(' ')}
      onClick={handleClick}
    >
      {/* icon 是稳定的盒子，图标填满它，不依赖图标包内部渲染细节。 */}
      <span data-part="icon" class="animal-back-top__icon" aria-hidden="true">
        <RocketIcon size={64} />
      </span>
    </button>
  );
}
