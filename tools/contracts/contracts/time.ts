import { defineContract } from '../src/define.mjs';

/**
 * Time —— L1，实时时钟卡片。
 *
 * 存量：React `animal-island-ui/src/components/Time`（约 110 行，dayjs 格式化 +
 * 每秒刷新 + default / game 两种变体）、Vue `animal-island-vue/src/components/Time`
 * （只有默认变体，且没有 props —— 两版并集以 React 为准）。
 *
 * 与 Countdown 同样有两个必须由 core 保证一致的部分：`weekdayFormat` / `dateFormat`
 * 的 token 展开，以及未挂载时的占位串。
 */
export const time = defineContract({
  name: 'time',
  level: 'L1',

  parts: {
    root: 'animal-time',
    clock: 'animal-time__clock',
    colon: 'animal-time__colon',
    date: 'animal-time__date',
    weekday: 'animal-time__weekday',
    dot: 'animal-time__dot',
    monthDay: 'animal-time__month-day',
    divider: 'animal-time__divider',
    gameDate: 'animal-time__game-date',
    gameMonthDay: 'animal-time__game-month-day',
    gameWeekday: 'animal-time__game-weekday',
  },

  props: {
    variant: "'default' | 'game' = 'default'",
    weekdayFormat: "string = 'dddd'",
    dateFormat: 'string?',
    locale: "'en' | 'zh-cn' = 'en'",
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    variant: '展示变体：default 时钟卡片，game 为竖排 HUD',
    weekdayFormat: '星期格式，支持 dayjs 核心 token（dddd / ddd / dd / d）',
    dateFormat: '月日格式，支持 dayjs 核心 token；缺省按 locale 取 M月D日 或 MMM D',
    locale: '日期行语言，决定星期与月份的名字',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },

  keyboard: ['Time 不可聚焦，也不接收键盘输入'],

  structure: {
    root: ['clock', 'date', 'divider', 'gameDate'],
    order:
      'default：root（role=timer，aria-live=off）> clock（HH + colon + MM）+ date（weekday + dot + monthDay）；' +
      'game：root > clock + divider + gameDate（gameMonthDay + gameWeekday）',
    wrapper: 'root 是 div，role="timer" + aria-live="off"，不主动播报',
  },

  decision: [
    {
      topic: '日期格式化的实现',
      verdict: '在 core 里实现 dayjs 核心 token 的子集，不引入 dayjs',
      reason:
        'Time 只用到十来个 token，而 dayjs 会给四个包各加一个运行时依赖。' +
        'token 展开必须四框架逐字一致，因此放进 `@animal-island/core` 的 `time.ts`。' +
        '未识别的字符原样保留，`[literal]` 按 dayjs 约定转义。',
      breaking: false,
    },
    {
      topic: '月份与星期名字的来源',
      verdict: '常量表，不使用 `Intl`',
      reason:
        'ICU 数据随运行环境版本变化，同一个 `dddd` 可能在 Node 与浏览器里得到不同文字。' +
        '常量表让四框架与服务端渲染结果确定。代价是不支持 en / zh-cn 之外的语言。',
      breaking: false,
    },
    {
      topic: 'SSR 首帧',
      verdict: '挂载前渲染与真实值等宽的 `--:--`，日期两段为空',
      reason:
        '首帧读 `new Date()` 会让服务端与客户端渲染出不同的分钟数，触发 hydration 警告。' +
        '占位串与数字等宽，切换时不引起布局跳动（与 Countdown 同一处理）。',
      breaking: false,
    },
    {
      topic: 'variant 的表达',
      verdict: '修饰符类名 `animal-time--game`，不是 `data-*`',
      reason:
        '§5.3：只有随交互翻转的布尔状态走 data-*。variant 是 props 直接派生的静态变体，' +
        '与 CountUp 的 `animal-count-up--island` 一致。',
      breaking: false,
    },
    {
      topic: 'Vue 存量的退化',
      verdict: '以 React 版为准补齐 props 与 game 变体（**breaking**）',
      reason:
        'Vue 存量只有默认变体的固定英文输出，没有 variant / locale / 两个格式 prop，' +
        '甚至不处理 SSR 首帧。本仓四框架必须接受同一组 props，因此 Vue 按 React 补齐。',
      breaking: true,
    },
  ],
});
