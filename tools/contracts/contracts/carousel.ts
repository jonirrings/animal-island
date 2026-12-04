import { defineContract } from '../src/define.mjs';

/**
 * Carousel —— L1，轮播。
 *
 * 存量：React `animal-island-ui/src/components/Carousel`（约 200 行）、
 * Vue `animal-island-vue/src/components/Carousel`（约 260 行）。
 * 两版行为一致：自动播放、循环、箭头、圆点、悬停/聚焦暂停、方向键导航。
 *
 * 与两版存量的最大差异是把「每个子元素一张」改为 `items` prop。
 * Svelte 的 snippet 无法枚举子节点，children / slot 的写法在四个框架里
 * 只有三个能表达；`items` 四框架都能表达，也与 Tabs 的写法一致。
 */
export const carousel = defineContract({
  name: 'carousel',
  level: 'L1',

  parts: {
    root: 'animal-carousel',
    rotationControl: 'animal-carousel__rotation-control',
    viewport: 'animal-carousel__viewport',
    slide: 'animal-carousel__slide',
    arrow: 'animal-carousel__arrow',
    prev: 'animal-carousel__prev',
    next: 'animal-carousel__next',
    dots: 'animal-carousel__dots',
    dot: 'animal-carousel__dot',
  },

  state: {
    active: ['data-active'],
  },

  props: {
    items: 'node[]',
    activeIndex: 'number?',
    defaultActiveIndex: 'number = 0',
    autoplay: 'boolean = false',
    interval: 'number = 3000',
    loop: 'boolean = true',
    showArrows: 'boolean = true',
    showDots: 'boolean = true',
    pauseOnHover: 'boolean = true',
    onChange: 'callback?',
    messages: 'DeepPartial<Messages.carousel>?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    items: '轮播内容，每一项是一张',
    activeIndex: '当前索引（受控）；缺省时组件自己维护',
    defaultActiveIndex: '非受控的初始索引',
    autoplay: '是否自动播放',
    interval: '自动播放间隔（毫秒），下限 1000',
    loop: '是否首尾循环',
    showArrows: '是否显示左右箭头',
    showDots: '是否显示圆点指示器',
    pauseOnHover: '鼠标悬停时暂停；键盘焦点进入时始终暂停',
    onChange: '切换后触发 (index)',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },

  messages: {
    ariaLabel: '轮播图',
    slideLabel: '第 {index} 张，共 {total} 张',
    previous: '上一张',
    next: '下一张',
    dotsLabel: '选择轮播页',
    dotLabel: '转到第 {index} 张',
    play: '播放',
    pause: '暂停',
    pauseAutoplay: '暂停自动播放',
    resumeAutoplay: '继续自动播放',
  },

  keyboard: [
    'root 可聚焦：ArrowLeft / ArrowRight 切到上一张 / 下一张，Home / End 到首尾',
    '父级在 keydown 上 preventDefault 后，组件不再处理该按键',
    '箭头、圆点与播放控制都是原生 button：Enter 与 Space 激活',
  ],

  structure: {
    root: ['rotationControl', 'viewport', 'arrow', 'dots'],
    order:
      'root（section，role=region，aria-roledescription=carousel，tabindex=0）> ' +
      'rotationControl? + viewport（slide × n）+ prev + next + dots（dot × n）',
    wrapper:
      '每张 slide 是 role=group + aria-roledescription=slide，当前张 aria-hidden="false" 且带 data-active，' +
      '其余 aria-hidden="true"；控制器只在多于一张时渲染',
  },

  decision: [
    {
      topic: '内容的传入方式',
      verdict: '统一为 `items` 数组，不再使用 children / 默认插槽（**breaking**）',
      reason:
        'Svelte 的 snippet 是单个渲染函数，无法枚举其中的直接子节点；' +
        '「每个子元素一张」在 React / Vue / Solid 能表达、Svelte 不能。' +
        '`items` 四框架都能表达，也与 Tabs 的 props 写法一致。',
      breaking: true,
    },
    {
      topic: '当前张的表达',
      verdict: '`data-active`，不再拼接 active 类名（**breaking**）',
      reason: '§5.3 / §5.7：随交互翻转的布尔状态走 data-*。',
      breaking: true,
    },
    {
      topic: '索引归一',
      verdict: '收敛、循环取模放 `@animal-island/core` 的 `carousel.ts`',
      reason:
        '循环模式下 `-1` 是最后一张、非循环模式下是 0，空列表恒为 0。' +
        '这些边界写四遍必然出现某框架首尾不衔接。',
      breaking: false,
    },
    {
      topic: '自动播放的暂停条件',
      verdict: '悬停（可关）、焦点进入（始终）、播放控制显式暂停，三者取并集',
      reason:
        '键盘用户把焦点移进轮播后，内容还在自动切换会让读屏与操作错位；' +
        '这一条不提供关闭开关。`pauseOnHover` 只控制鼠标悬停。',
      breaking: false,
    },
    {
      topic: '间隔下限',
      verdict: '`interval` 小于 1000ms 时按 1000ms 处理',
      reason:
        '过快的自动切换既是无障碍问题，也让用户无法完成一次点击。上游同样取 `max(interval, 1000)`。',
      breaking: false,
    },
    {
      topic: '无障碍标签的来源',
      verdict: '`messages.ariaLabel`，默认「轮播图」',
      reason:
        'React 存量用原生 `aria-label` prop、Vue 用 `ariaLabel`，两版名字不同。' +
        '统一进 messages 后与其余组件一致，也能被 LocaleProvider 覆盖。',
      breaking: true,
    },
  ],
});
