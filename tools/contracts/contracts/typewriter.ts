import { defineContract } from '../src/define.mjs';

/**
 * Typewriter —— L1，逐字显示 children。
 *
 * 存量：React `animal-island-ui/src/components/Typewriter`、
 * Vue `animal-island-vue/src/components/Typewriter`。
 *
 * 这是唯一的 headless 组件：它不渲染任何包裹元素，只把裁剪后的 children
 * 原样交回父级（React 用 Fragment + cloneElement，Vue 用 cloneVNode，
 * Solid/Svelte 直接返回裁剪结果）。因此 parts 为空，keyboard 为空。
 */
export const typewriter = defineContract({
  name: 'typewriter',
  level: 'L1',
  headless: true,

  parts: {},

  props: {
    children: 'node',
    speed: 'number = 90',
    trigger: 'unknown',
    autoPlay: 'boolean = true',
    onDone: 'callback?',
  },
  propDocs: {
    children: '逐字显示的内容，保留原有元素结构 / 换行 / 样式',
    speed: '每字间隔 (ms)，默认 90',
    trigger: '外部触发重新播放，值变化即重启',
    autoPlay: '是否自动播放，默认 true；false 时直接显示全部',
    onDone: '播放完成后触发一次',
  },


  keyboard: [],

  structure: {
    root: [],
    order:
      '不产生布局盒；React/Vue/Solid 把裁剪后的 children 直接交回父级，' +
      'Svelte 允许一个 display:contents 的宿主 span（无类名、无盒）',
  },

  decision: [
    {
      topic: '无 DOM 契约的组件如何进契约体系',
      verdict: '契约新增 `headless: true`，允许 parts 为空、structure.root 为空数组',
      reason:
        'P0 的失误记录里有一条：「Typewriter 用 span 包裹会破坏零布局影响，改回 Fragment」。' +
        '零包裹是这个组件的核心语义，如果契约强制要求 parts.root，就等于逼实现加一层包裹。' +
        'headless 只放宽类名部分，props / keyboard / structure 仍然必填，导出对齐检查也照常生效。',
      breaking: false,
    },
    {
      topic: 'autoPlay=false 时的 onDone',
      verdict: '不触发 onDone',
      reason:
        'autoPlay=false 的语义是「不播放、直接全显」，不存在「播放完成」这件事。' +
        'Vue/Svelte 存量即如此；React 存量的 effect 在挂载时就会因为 count >= total 触发一次，' +
        '属于实现副作用，本次一并对齐到 Vue 语义。',
      breaking: false,
    },
    {
      topic: 'Svelte 的 display:contents 宿主',
      verdict: '允许一个无类名的 display:contents span，不视为包裹',
      reason:
        'Svelte 的 snippet 不透明，无法像 React 那样 cloneElement 逐层裁剪文本，' +
        '需要在挂载后对 DOM 文本节点操作，因此必须拿到一个宿主引用。' +
        'display:contents 让宿主不生成布局盒，视觉与布局影响为零；' +
        '契约的 headless 约束因此定义为「无布局盒」，而不是「无元素节点」。' +
        '宿主不带任何 animal- 类名，也不会成为样式选择器的落点。',
      breaking: false,
    },
    {
      topic: 'trigger 的类型',
      verdict: 'unknown，值变化即重启',
      reason:
        '常见用法是递增计数或弹窗打开次数。约束成 number 会排除字符串 key；' +
        '约束成特定对象会强迫使用方包一层。四框架都用「值变化」判断，比较方式按各框架惯用法' +
        '（React effect 依赖、Vue watch、Solid/Svelte 响应式依赖）。',
      breaking: false,
    },
  ],
});
