import { defineContract } from '../src/define.mjs';

/**
 * CountUp —— L1，数字滚动。
 *
 * 存量：React `animal-island-ui/src/components/CountUp`（371 行，缓动插值 +
 * 千分位格式化 + 结束庆祝动效 + onComplete 重播）。
 *
 * `children` 是 render prop（`{ value, reset }`）。四框架都有对应表达：
 * React 用函数子节点、Vue 用作用域插槽、Svelte 用带参数的 snippet、Solid 用函数子节点，
 * 因此保留为契约里的一个 prop，而不是拆成各框架自己的插槽约定。
 */
export const countUp = defineContract({
  name: 'count-up',
  level: 'L1',

  parts: {
    root: 'animal-count-up',
    plateWrap: 'animal-count-up__plate-wrap',
    plate: 'animal-count-up__plate',
    affix: 'animal-count-up__affix',
    number: 'animal-count-up__number',
    effects: 'animal-count-up__effects',
    ring: 'animal-count-up__ring',
    sparkles: 'animal-count-up__sparkles',
    sparkle: 'animal-count-up__sparkle',
    badgeWrap: 'animal-count-up__badge-wrap',
    badge: 'animal-count-up__badge',
    srOnly: 'animal-count-up__sr-only',
  },

  state: {
    counting: ['data-counting'],
    celebrating: ['data-celebrating'],
    bordered: ['data-bordered'],
  },

  props: {
    start: 'number = 0',
    end: 'number',
    duration: 'number = 2',
    isCounting: 'boolean = false',
    decimalPlaces: 'number',
    decimalSeparator: "string = '.'",
    thousandsSeparator: "string = ''",
    easing: "CountUpEasing = 'easeOutCubic'",
    formatter: 'callback?',
    updateInterval: 'number = 0',
    prefix: 'node',
    suffix: 'node',
    size: "'small' | 'middle' | 'large' = 'middle'",
    variant: "'default' | 'island' = 'default'",
    bordered: 'boolean = false',
    celebrate: 'boolean | CountUpCelebrateOptions = false',
    onUpdate: 'callback?',
    onComplete: 'callback?',
    children: 'render?(state)',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    start: '起始值',
    end: '目标值',
    duration: '动画时长（秒），0 表示直接到位',
    isCounting: '是否开始计数；改回 false 会暂停并保留当前值，再改回 true 从暂停处继续',
    decimalPlaces: '小数位数，缺省取 start / end 中较大的那个',
    decimalSeparator: '小数点符号',
    thousandsSeparator: '千分位符号，默认不分组',
    easing: '缓动曲线名或自定义函数；未知名字回退到 easeOutCubic',
    formatter: '完全接管数字格式化，优先级高于三个格式化成因',
    updateInterval: '展示值刷新间隔（秒），0 表示每帧刷新',
    prefix: '数字前缀，如货币符号',
    suffix: '数字后缀，如单位',
    size: '尺寸',
    variant: '外观：default 白底卡片，island 米色虚线卡片',
    bordered: '数字块是否带边框',
    celebrate: '结束后的庆祝动效；传对象可再带一张贴纸文案',
    onUpdate: '展示值每次变化时触发',
    onComplete: '计数结束时触发，可返回 { shouldRepeat, delay, newStartAt } 自动重播',
    children: '渲染函数，收到 { value, reset }，可完全接管数字的渲染',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },

  keyboard: ['CountUp 不可聚焦；计数过程中不播报，静止后由 role="status" 播报最终值'],

  structure: {
    root: ['plateWrap', 'srOnly'],
    order:
      'root（role=status）> plateWrap >（celebrating 时 effects：ring ×2 + sparkles + badgeWrap）+ ' +
      'plate >（affix? + number + affix?）；数字块 aria-hidden，读屏文本单独放在 srOnly',
  },

  decision: [
    {
      topic: '计数过程中的读屏播报',
      verdict: '`data-counting` 期间 srOnly 文本为空，结束后再播报最终值',
      reason:
        '每帧播报一次会让读屏连续读几十个数。计数是视觉反馈，最终值才是需要传达的信息。',
      breaking: false,
    },
    {
      topic: '渲染函数的存在形式',
      verdict: '保留为 `children` 的 render prop / 作用域插槽，不拆成四个框架各自的约定',
      reason:
        '四种框架都能表达「把 state 交给调用方渲染」，把它写进契约后四份实现的对外形状一致；' +
        '拆成「React 用 render prop、Vue 用 slot」会让同一份用法在四个框架的文档里出现四种写法。',
      breaking: false,
    },
    {
      topic: '重复渲染的节流',
      verdict: '只在格式化后的文案真正变化时才提交一次渲染',
      reason:
        '长时长动画每帧都 setState 会让整棵子树重建几十次。按文案比对后，' +
        '`duration` 很长时实际渲染次数等于数字的变化次数，而不是帧数。',
      breaking: false,
    },
    {
      topic: '状态用 data-*',
      verdict: '`bordered` / `celebrating` / `counting` 走 data-*（**breaking**）',
      reason: '§5.3 / §5.7：布尔状态走 data-*。上游用 `.bordered` / `.celebrating` 类名。',
      breaking: true,
    },
  ],
});
