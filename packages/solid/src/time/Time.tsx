import { resolveTimeParts, type TimeLocale } from '@animal-island/core';
import { createSignal, omit, onSettled } from 'solid-js';
import type { JSX } from '@solidjs/web';

/** 展示变体：default 时钟卡片（时间 + 日期胶囊）/ game 竖排 HUD。 */
export type TimeVariant = 'default' | 'game';

export interface TimeProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  /** 展示变体，默认 default */
  variant?: TimeVariant;
  /** 星期格式，支持 dayjs 核心 token（dddd / ddd / dd / d） */
  weekdayFormat?: string;
  /** 月日格式，支持 dayjs 核心 token；缺省按 locale 决定 */
  dateFormat?: string;
  /** 日期行语言，默认 en */
  locale?: TimeLocale;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Time —— L1（tools/contracts/contracts/time.ts）。
 *
 * 首帧为 `null`，渲染等宽占位串；`onMount` 之后才读真实时间并起秒表。
 */
export function Time(props: TimeProps): JSX.Element {
  const rest = omit(
    props,
    'variant',
    'weekdayFormat',
    'dateFormat',
    'locale',
    'class',
  );

  const [now, setNow] = createSignal<Date | null>(null);

  // Solid 2 用 onSettled 取代 1.x 的 onMount + onCleanup：setup 与 teardown 成对。
  onSettled(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1_000);
    return () => window.clearInterval(timer);
  });

  const parts = () =>
    resolveTimeParts(now(), {
      locale: props.locale,
      weekdayFormat: props.weekdayFormat,
      dateFormat: props.dateFormat,
    });

  const variant = () => props.variant ?? 'default';

  return (
    <div
      {...rest}
      data-part="root"
      role="timer"
      aria-live="off"
      class={['animal-time', `animal-time--${variant()}`, props.class]
        .filter(Boolean)
        .join(' ')}
    >
      <div data-part="clock" class="animal-time__clock">
        {parts().hour}
        <span data-part="colon" class="animal-time__colon">
          :
        </span>
        {parts().minute}
      </div>

      {variant() === 'game' ? (
        <>
          <div data-part="divider" class="animal-time__divider" aria-hidden="true" />
          <div data-part="gameDate" class="animal-time__game-date">
            <span data-part="gameMonthDay" class="animal-time__game-month-day">
              {parts().monthDay}
            </span>
            <span data-part="gameWeekday" class="animal-time__game-weekday">
              {parts().weekday}
            </span>
          </div>
        </>
      ) : (
        <div data-part="date" class="animal-time__date">
          <span data-part="weekday" class="animal-time__weekday">
            {parts().weekday}
          </span>
          <span data-part="dot" class="animal-time__dot" aria-hidden="true">
            ·
          </span>
          <span data-part="monthDay" class="animal-time__month-day">
            {parts().monthDay}
          </span>
        </div>
      )}
    </div>
  );
}
