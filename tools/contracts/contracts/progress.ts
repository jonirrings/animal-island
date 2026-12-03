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
    tone: ['data-tone'],
    noTransition: ['data-no-transition'],
  },

  props: {
    percent: 'number',
    size: "'small' | 'middle' | 'large' = 'middle'",
    variant: "'sweet-corner' | 'forest-grove' | 'starry-camp' | 'coffee-break'",
    tone: "'mint' | 'yellow' | 'green' | 'brown' | 'pink' = 'mint'",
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
  propDocs: {
    percent: '当前百分比，0–100',
    size: '尺寸',
    variant: 'fill 背景场景图；只输出 data-scene，图片走 --animal-scene-* 变量',
    tone: '预设配色；mint 为默认渐变。variant / color 优先于它',
    color: '自定义 fill 颜色',
    wave: '是否在 fill 上叠加波浪装饰',
    animated: '波浪是否播放（仅 wave 时有效）',
    showInfo: '是否显示百分比文字',
    infoFormat: '自定义文字格式化',
    infoPosition: '百分比文字位置',
    duration: 'fill 宽度动画时长（秒），0 = 不动画',
    ariaLabel: 'progressbar 的无障碍标签',
    ariaLabelledby: '关联外部可见标题的 id',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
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
      topic: '预设配色走 tone 还是 color',
      verdict: '`tone` 提供 mint / yellow / green / brown / pink 五个预设，`color` 仍是任意 CSS 颜色',
      reason:
        '上游 React 4.1 新增 tone：四个非 mint 取值是调用方指定的精确色，完成态各自有专门的提亮渐变。' +
        '把预设塞进 color 会让「精确色 + 完成态」这一对语义无处安放，也会让文档只能写死色值。' +
        '优先级沿用上游：variant > color > tone；tone 只影响 fill 背景，不改 track 与文字。',
      breaking: false,
    },
    {
      topic: 'tone 在 DOM 上的表达',
      verdict: 'fill 始终输出 `data-tone="<tone>"`（含默认 mint），样式按非 mint 取值着色',
      reason:
        '§5.3 / §5.7：枚举状态走 data-*，不新增 tone-* 类名。' +
        '与 data-scene 不同，tone 有确定的默认值 mint，始终输出可以让「当前生效的配色」在 DOM 上可读；' +
        'mint 不需要额外规则，回落到 fill 自带的薄荷渐变。',
      breaking: false,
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
