import { defineContract } from '../src/define.mjs';

/**
 * NoData —— L0，空态。
 *
 * 存量：React `animal-island-ui/src/components/NoData`、
 * Vue `animal-island-vue/src/components/NoData`。两版语义一致：
 * `undefined` 用默认内容，`null` / `false` 才是「主动隐藏」。
 *
 * 内置插画来自图标包（`NoDataIcon` / `SearchIcon`），组件包只把它们作为 peer 引用，
 * 不内联图片资源（§5.6、D5）。
 */
export const noData = defineContract({
  name: 'no-data',
  level: 'L0',

  parts: {
    root: 'animal-no-data',
    artwork: 'animal-no-data__artwork',
    sceneIcon: 'animal-no-data__scene-icon',
    symbol: 'animal-no-data__symbol',
    title: 'animal-no-data__title',
    description: 'animal-no-data__description',
    actions: 'animal-no-data__actions',
  },

  state: {
    bordered: ['data-bordered'],
    customIcon: ['data-custom-icon'],
  },

  props: {
    variant: "'default' | 'search' | 'simple' = 'default'",
    size: "'small' | 'medium' | 'large' = 'medium'",
    title: 'node | null | false',
    description: 'node | null | false',
    icon: 'node | null | false',
    extra: 'node | null | false',
    children: 'node',
    bordered: 'boolean = false',
    className: 'string?',
  },
  propDocs: {
    variant: '展示风格，默认 default',
    size: '尺寸，默认 medium',
    title: '标题，默认「暂无数据」，search 默认「没有找到相关结果」；null / false 隐藏',
    description: '说明内容，默认不显示',
    icon: '自定义装饰图标；null / false 隐藏图标',
    extra: '操作区，推荐放置 Button；优先于 children',
    children: '操作区的简写',
    bordered: '显示奶油色背景与沙色虚线边框，默认 false',
    className: '使用方类名，追加在内置类名之后',
  },


  keyboard: ['NoData 不可聚焦；操作区里的按钮按自身语义参与 Tab 顺序'],

  structure: {
    root: ['artwork', 'title', 'description', 'actions'],
    order:
      'artwork、title、description、actions 依次渲染，各自按「undefined 用默认 / null 或 false 隐藏」决定是否存在；' +
      'artwork 与其内层均 aria-hidden',
  },

  decision: [
    {
      topic: '`title` 与原生 title 属性重名',
      verdict: '组件自己的 `title` 覆盖原生 tooltip 属性',
      reason:
        '两版都是如此（React 用 Omit<HTMLAttributes, "title">）。空态的标题是本组件的主内容，' +
        '同名时优先于 HTML 的原生 tooltip；需要原生 tooltip 时使用方用 `data-title` 或包一层。',
      breaking: false,
    },
    {
      topic: 'bordered 与自定义图标的表达',
      verdict: '用 `data-bordered` / `data-custom-icon`，不再输出 `--bordered` / `__artwork--custom`（**breaking**）',
      reason:
        'PORTING-PLAN §5.3 / §5.7：布尔状态一律 data-*。这两个都是 prop 派生的布尔开关，' +
        '与 Badge 的 dot / standalone 同类。Vue 存量用类名，迁移时改名。',
      breaking: true,
    },
    {
      topic: '操作区的优先级',
      verdict: '`extra` 优先于 children / 默认插槽',
      reason:
        '两版一致：extra 是显式指定的操作区，children 是简写。两者同时给时用 extra，' +
        '避免出现两个操作区。',
      breaking: false,
    },
    {
      topic: '默认图标来自哪里',
      verdict: '内置插画来自图标包，作为 peer 依赖外部化，不打进组件包',
      reason:
        '图标独立演进（已到 1.x），组件只用到两个图标。与 Button / Collapse 的既有做法一致（D5）。',
      breaking: false,
    },
  ],
});
