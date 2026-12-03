import { defineContract } from '../src/define.mjs';

/**
 * Progress —— L0，进度条。
 *
 * 存量：React `animal-island-ui/src/components/Progress`（Wave 装饰、4 张场景图）、
 * Vue `animal-island-vue/src/components/Progress`（多 infoPosition 三种位置）。
 *
 * 场景图按 §5.6 不再打包进组件：fill 只输出 `data-scene`，样式里读
 * `--animal-scene-*` 变量，由使用方或未来的可选资源包赋值。
 */
export const progress = defineContract({
  name: 'progress',
  level: 'L0',

  parts: {
    root: 'animal-progress',
    row: 'animal-progress__row',
    track: 'animal-progress__track',
    fill: 'animal-progress__fill',
    info: 'animal-progress__info',
    infoInside: 'animal-progress__info-inside',
    wave: 'animal-progress__wave',
  },

  state: {
    scene: ['data-scene'],
    noTransition: ['data-no-transition'],
  },

  props: {
    percent: 'number',
    size: "'small' | 'middle' | 'large' = 'middle'",
    variant: "'sweet-corner' | 'forest-grove' | 'starry-camp' | 'coffee-break'",
    color: 'string',
    wave: 'boolean = false',
    animated: 'boolean = true',
    showInfo: 'boolean = true',
    infoFormat: 'callback?',
    infoPosition: "'inside' | 'right' | 'top' = 'right'",
    duration: 'number = 0.6',
    ariaLabel: 'string?',
    ariaLabelledby: 'string?',
    className: 'string?',
    style: 'style?',
  },

  keyboard: ['Progress 不可聚焦；读屏依赖 role="progressbar" 与 aria-valuenow'],

  structure: {
    root: ['row'],
    order:
      'row > (info--top) > track > (fill > wave, infoInside) > (info--right)；' +
      'track 只承担轨道视觉，fill 绝对定位在 track 内并按百分比设宽',
  },

  decision: [
    {
      topic: '场景图的交付方式',
      verdict: 'fill 输出 `data-scene="<variant>"`，样式读 `--animal-scene-<variant>` 变量（**breaking**）',
      reason:
        'PORTING-PLAN §5.6 规定插画零资源依赖：组件包与样式包都不带图片。' +
        '两版存量在组件里 new URL / import 4 张 SVG，会让组件包体积多出几百 KB。' +
        '改为变量后，使用方换图只改一个 CSS 变量；未赋值时回退到默认渐变。',
      breaking: true,
    },
    {
      topic: 'infoPosition 的取值',
      verdict: '保留 Vue 的 inside / right / top，默认 right',
      reason: '按 §4.4 行为取并集：React 固定右侧，Vue 有 inside 与 top。三种位置只是布局差异，成本低。',
      breaking: false,
    },
    {
      topic: 'inside 文字的两处落点',
      verdict: '进度 ≥ 18% 时文字在 fill 内随进度移动，否则退到 track 右侧',
      reason:
        'fill 太窄时白色文字会落在沙色轨道上看不清（Vue 存量的 INSIDE_MIN_FILL 常量）。' +
        '四框架沿用同一个阈值，契约只声明 part，不声明「文字在哪一层」。',
      breaking: false,
    },
    {
      topic: '波浪动画的播放控制',
      verdict: '只按 `animated && 0 < percent < 100` 设置 play-state，不做视口观察',
      reason:
        'Wave 与 Divider 共用同一份样式 mixin。Divider 是常驻装饰，值得做 IntersectionObserver；' +
        '进度条通常短暂出现、且在 0% / 100% 时本就停止，额外观察的收益小于四框架各写一套的成本。',
      breaking: false,
    },
    {
      topic: 'duration=0 的表达',
      verdict: '`data-no-transition`（存在即真），不再输出 `--no-transition` 类名（**breaking**）',
      reason: '§5.3 / §5.7：布尔状态走 data-*。',
      breaking: true,
    },
  ],
});
