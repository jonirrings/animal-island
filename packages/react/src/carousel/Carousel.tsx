'use client';

import { carouselClamp, carouselNormalize, fillTemplate } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  useCallback,
  useEffect,
  useState,
  type ComponentPropsWithoutRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export interface CarouselProps
  extends Omit<ComponentPropsWithoutRef<'section'>, 'children' | 'onChange'> {
  /** 轮播内容，每一项是一张 */
  items: ReactNode[];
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
}

/**
 * Carousel —— L1（tools/contracts/contracts/carousel.ts）。
 *
 * 索引归一来自 core；自动播放在悬停、聚焦或显式暂停时停止。
 */
export function Carousel({
  items,
  activeIndex,
  defaultActiveIndex = 0,
  autoplay = false,
  interval = 3_000,
  loop = true,
  showArrows = true,
  showDots = true,
  pauseOnHover = true,
  onChange,
  messages,
  className,
  onKeyDown,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...rest
}: CarouselProps) {
  const text = useScopedMessages('carousel', messages);
  const length = items.length;
  const lastIndex = Math.max(length - 1, 0);

  const [innerIndex, setInnerIndex] = useState(() => carouselClamp(defaultActiveIndex, length));
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [rotationPaused, setRotationPaused] = useState(false);

  const currentIndex = carouselClamp(activeIndex ?? innerIndex, length);
  const paused = hoverPaused || focusPaused || rotationPaused;
  const hasControls = length > 1;

  const goTo = useCallback(
    (nextIndex: number) => {
      if (length === 0) return;
      const target = carouselNormalize(nextIndex, length, loop);
      if (target === currentIndex) return;
      if (activeIndex === undefined) setInnerIndex(target);
      onChange?.(target);
    },
    [activeIndex, currentIndex, length, loop, onChange],
  );

  useEffect(() => {
    if (!autoplay || paused || length < 2) return undefined;
    const timer = window.setInterval(
      () => goTo(currentIndex + 1),
      Math.max(interval, 1_000),
    );
    return () => window.clearInterval(timer);
  }, [autoplay, currentIndex, goTo, interval, length, paused]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowLeft') goTo(currentIndex - 1);
    else if (event.key === 'ArrowRight') goTo(currentIndex + 1);
    else if (event.key === 'Home') goTo(0);
    else if (event.key === 'End') goTo(lastIndex);
    else return;
    event.preventDefault();
  };

  const handleMouseEnter = (event: MouseEvent<HTMLElement>) => {
    if (pauseOnHover) setHoverPaused(true);
    onMouseEnter?.(event);
  };

  const handleMouseLeave = (event: MouseEvent<HTMLElement>) => {
    setHoverPaused(false);
    onMouseLeave?.(event);
  };

  const handleFocus = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusPaused(true);
    onFocus?.(event);
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusPaused(false);
    onBlur?.(event);
  };

  const toggleRotation = () => {
    if (paused) {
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
      aria-label={text.ariaLabel}
      tabIndex={0}
      className={cx('animal-carousel', className)}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {hasControls && autoplay ? (
        <button
          type="button"
          data-part="rotationControl"
          className="animal-carousel__rotation-control"
          aria-label={paused ? text.resumeAutoplay : text.pauseAutoplay}
          onClick={toggleRotation}
        >
          {paused ? text.play : text.pause}
        </button>
      ) : null}

      <div data-part="viewport" className="animal-carousel__viewport">
        {items.map((item, index) => {
          const active = index === currentIndex;
          return (
            <div
              key={index}
              data-part="slide"
              data-active={active ? '' : undefined}
              className="animal-carousel__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={fillTemplate(text.slideLabel, { index: index + 1, total: length })}
              aria-hidden={!active}
            >
              {item}
            </div>
          );
        })}
      </div>

      {hasControls && showArrows ? (
        <>
          <button
            type="button"
            data-part="prev"
            className="animal-carousel__prev animal-carousel__arrow"
            aria-label={text.previous}
            disabled={!loop && currentIndex === 0}
            onClick={() => goTo(currentIndex - 1)}
          />
          <button
            type="button"
            data-part="next"
            className="animal-carousel__next animal-carousel__arrow"
            aria-label={text.next}
            disabled={!loop && currentIndex === lastIndex}
            onClick={() => goTo(currentIndex + 1)}
          />
        </>
      ) : null}

      {hasControls && showDots ? (
        <div
          data-part="dots"
          className="animal-carousel__dots"
          role="group"
          aria-label={text.dotsLabel}
        >
          {items.map((_, index) => {
            const active = index === currentIndex;
            return (
              <button
                key={index}
                type="button"
                data-part="dot"
                data-active={active ? '' : undefined}
                className="animal-carousel__dot"
                aria-label={fillTemplate(text.dotLabel, { index: index + 1 })}
                aria-current={active ? 'true' : undefined}
                onClick={() => goTo(index)}
              />
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

Carousel.displayName = 'Carousel';
