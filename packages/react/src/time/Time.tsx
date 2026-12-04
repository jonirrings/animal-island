'use client';

import {
  resolveTimeParts,
  type TimeLocale,
  type TimeParts,
} from '@animal-island/core';
import { useEffect, useState, type ComponentPropsWithoutRef } from 'react';

import { cx } from '../internal/attrs.js';

/** 展示变体：default 时钟卡片（时间 + 日期胶囊）/ game 竖排 HUD。 */
export type TimeVariant = 'default' | 'game';

export interface TimeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** 展示变体，默认 default */
  variant?: TimeVariant;
  /** 星期格式，支持 dayjs 核心 token（dddd / ddd / dd / d） */
  weekdayFormat?: string;
  /** 月日格式，支持 dayjs 核心 token；缺省按 locale 决定 */
  dateFormat?: string;
  /** 日期行语言，默认 en */
  locale?: TimeLocale;
}

/**
 * Time —— L1（tools/contracts/contracts/time.ts）。
 *
 * 每秒刷新一次。首帧渲染等宽的占位串而不是 `new Date()`：
 * 服务端与客户端各读一次时钟会渲染出不同的分钟数。
 */
export function Time({
  variant = 'default',
  weekdayFormat = 'dddd',
  dateFormat,
  locale = 'en',
  className,
  ...rest
}: TimeProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      {...rest}
      data-part="root"
      role="timer"
      aria-live="off"
      className={cx('animal-time', `animal-time--${variant}`, className)}
    >
      <TimeFace
        parts={resolveTimeParts(now, { locale, weekdayFormat, dateFormat })}
        variant={variant}
      />
    </div>
  );
}

/** 两种变体共享同一份文本，只有排列结构不同。 */
function TimeFace({ parts, variant }: { parts: TimeParts; variant: TimeVariant }) {
  const clock = (
    <div data-part="clock" className="animal-time__clock">
      {parts.hour}
      <span data-part="colon" className="animal-time__colon">
        :
      </span>
      {parts.minute}
    </div>
  );

  if (variant === 'game') {
    return (
      <>
        {clock}
        <div data-part="divider" className="animal-time__divider" aria-hidden="true" />
        <div data-part="gameDate" className="animal-time__game-date">
          <span data-part="gameMonthDay" className="animal-time__game-month-day">
            {parts.monthDay}
          </span>
          <span data-part="gameWeekday" className="animal-time__game-weekday">
            {parts.weekday}
          </span>
        </div>
      </>
    );
  }

  return (
    <>
      {clock}
      <div data-part="date" className="animal-time__date">
        <span data-part="weekday" className="animal-time__weekday">
          {parts.weekday}
        </span>
        <span data-part="dot" className="animal-time__dot" aria-hidden="true">
          ·
        </span>
        <span data-part="monthDay" className="animal-time__month-day">
          {parts.monthDay}
        </span>
      </div>
    </>
  );
}

Time.displayName = 'Time';
