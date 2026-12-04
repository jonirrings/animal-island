import { carouselClamp, carouselNormalize, fillTemplate } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { For, Show, createEffect, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

/** Solid 2 的事件 prop 可能是函数，也可能是 `[handler, data]` 绑定元组。 */
function callHandler(handler: unknown, event: Event): void {
  if (!handler) return;
  if (typeof handler === 'function') {
    (handler as (event: Event) => void)(event);
  } else if (Array.isArray(handler)) {
    const [fn, data] = handler as [(data: unknown, event: Event) => void, unknown];
    fn(data, event);
  }
}

export interface CarouselProps
  extends Omit<JSX.HTMLAttributes<HTMLElement>, 'class' | 'children' | 'onChange'> {
  /** 轮播内容，每一项是一张 */
  items: JSX.Element[];
  /** 当前索引（受控）；缺省时组件自己维护 */
  activeIndex?: number;
  /** 非受控的初始索引 */
  defaultActiveIndex?: number;
  /** 是否自动播放 */
  autoplay?: boolean;
  /** 自动播放间隔（毫秒），下限 1000 */
  interval?: number;
  /** 是否首尾循环 */
  loop?: boolean;
  /** 是否显示左右箭头 */
  showArrows?: boolean;
  /** 是否显示圆点指示器 */
  showDots?: boolean;
  /** 鼠标悬停时暂停；键盘焦点进入时始终暂停 */
  pauseOnHover?: boolean;
  /** 切换后触发 */
  onChange?: (index: number) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['carousel']>;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Carousel —— L1（tools/contracts/contracts/carousel.ts）。
 *
 * 索引归一来自 core；自动播放在悬停、聚焦或显式暂停时停止。
 */
export function Carousel(props: CarouselProps): JSX.Element {
  const rest = omit(
    props,
    'items',
    'activeIndex',
    'defaultActiveIndex',
    'autoplay',
    'interval',
    'loop',
    'showArrows',
    'showDots',
    'pauseOnHover',
    'onChange',
    'messages',
    'class',
    'onKeyDown',
    'onMouseEnter',
    'onMouseLeave',
    'onFocusIn',
    'onFocusOut',
  );
  const text = useScopedMessages('carousel', () => props.messages);

  const length = () => props.items.length;
  const lastIndex = () => Math.max(length() - 1, 0);

  const [innerIndex, setInnerIndex] = createSignal(
    carouselClamp(props.defaultActiveIndex ?? 0, length()),
  );
  const [hoverPaused, setHoverPaused] = createSignal(false);
  const [focusPaused, setFocusPaused] = createSignal(false);
  const [rotationPaused, setRotationPaused] = createSignal(false);

  const currentIndex = () => carouselClamp(props.activeIndex ?? innerIndex(), length());
  const paused = () => hoverPaused() || focusPaused() || rotationPaused();
  const hasControls = () => length() > 1;

  const goTo = (nextIndex: number) => {
    if (length() === 0) return;
    const target = carouselNormalize(nextIndex, length(), props.loop ?? true);
    if (target === currentIndex()) return;
    if (props.activeIndex === undefined) setInnerIndex(target);
    props.onChange?.(target);
  };

  createEffect(
    () => {
      if (!props.autoplay || paused() || length() < 2) return null;
      return [currentIndex(), Math.max(props.interval ?? 3_000, 1_000)] as const;
    },
    (config) => {
      if (!config) return undefined;
      const [index, ms] = config;
      const timer = window.setInterval(() => goTo(index + 1), ms);
      return () => window.clearInterval(timer);
    },
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    callHandler(props.onKeyDown, event);
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowLeft') goTo(currentIndex() - 1);
    else if (event.key === 'ArrowRight') goTo(currentIndex() + 1);
    else if (event.key === 'Home') goTo(0);
    else if (event.key === 'End') goTo(lastIndex());
    else return;
    event.preventDefault();
  };

  const toggleRotation = () => {
    if (paused()) {
      setHoverPaused(false);
      setFocusPaused(false);
      setRotationPaused(false);
    } else {
      setRotationPaused(true);
    }
  };

  return (
    <section
      {...rest}
      data-part="root"
      role="region"
      aria-roledescription="carousel"
      aria-label={text().ariaLabel}
      tabindex={0}
      class={['animal-carousel', props.class].filter(Boolean).join(' ')}
      onKeyDown={handleKeyDown}
      onMouseEnter={(event) => {
        if (props.pauseOnHover ?? true) setHoverPaused(true);
        callHandler(props.onMouseEnter, event);
      }}
      onMouseLeave={(event) => {
        setHoverPaused(false);
        callHandler(props.onMouseLeave, event);
      }}
      onFocusIn={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusPaused(true);
        }
        callHandler(props.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusPaused(false);
        }
        callHandler(props.onFocusOut, event);
      }}
    >
      <Show when={hasControls() && props.autoplay}>
        <button
          type="button"
          data-part="rotationControl"
          class="animal-carousel__rotation-control"
          aria-label={paused() ? text().resumeAutoplay : text().pauseAutoplay}
          onClick={toggleRotation}
        >
          {paused() ? text().play : text().pause}
        </button>
      </Show>

      <div data-part="viewport" class="animal-carousel__viewport">
        <For each={props.items}>
          {(item, index) => (
            <div
              data-part="slide"
              data-active={index() === currentIndex() ? '' : undefined}
              class="animal-carousel__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={fillTemplate(text().slideLabel, {
                index: index() + 1,
                total: length(),
              })}
              aria-hidden={index() !== currentIndex() ? 'true' : 'false'}
            >
              {item}
            </div>
          )}
        </For>
      </div>

      <Show when={hasControls() && (props.showArrows ?? true)}>
        <button
          type="button"
          data-part="prev"
          class="animal-carousel__prev animal-carousel__arrow"
          aria-label={text().previous}
          disabled={!(props.loop ?? true) && currentIndex() === 0}
          onClick={() => goTo(currentIndex() - 1)}
        />
        <button
          type="button"
          data-part="next"
          class="animal-carousel__next animal-carousel__arrow"
          aria-label={text().next}
          disabled={!(props.loop ?? true) && currentIndex() === lastIndex()}
          onClick={() => goTo(currentIndex() + 1)}
        />
      </Show>

      <Show when={hasControls() && (props.showDots ?? true)}>
        <div
          data-part="dots"
          class="animal-carousel__dots"
          role="group"
          aria-label={text().dotsLabel}
        >
          <For each={props.items}>
            {(_, index) => (
              <button
                type="button"
                data-part="dot"
                data-active={index() === currentIndex() ? '' : undefined}
                class="animal-carousel__dot"
                aria-label={fillTemplate(text().dotLabel, { index: index() + 1 })}
                aria-current={index() === currentIndex() ? 'true' : undefined}
                onClick={() => goTo(index())}
              />
            )}
          </For>
        </div>
      </Show>
    </section>
  );
}
