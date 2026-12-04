import { defineContract } from '../src/define.mjs';

/**
 * Tooltip —— L2，浮层族里最轻的一个。
 *
 * 存量：React `animal-island-ui/src/components/Tooltip`、
 * Vue `animal-island-vue/src/components/Tooltip`。
 *
 * 它与其余 L2 的区别是**不做任何测量**：气泡位置完全由 placement 修饰符类名 +
 * CSS 绝对定位决定，没有 `getBoundingClientRect`、没有 portal、不需要新的 core 模块。
 * 因此它是浮层族（Tooltip → Select → DatePicker / TimePicker）的起点：
 * 先用它把 `data-state=open`、`aria-describedby`、placement 修饰符这三条契约定死。
 */
export const tooltip = defineContract({
  name: 'tooltip',
  level: 'L2',

  parts: {
    root: 'animal-tooltip',
    trigger: 'animal-tooltip__trigger',
    bubble: 'animal-tooltip__bubble',
    content: 'animal-tooltip__content',
    islandBody: 'animal-tooltip__island-body',
    islandSvg: 'animal-tooltip__island-svg',
    islandContent: 'animal-tooltip__island-content',
  },

  state: {
    open: ['data-state=open'],
    closed: ['data-state=closed'],
  },

  props: {
    title: 'node',
    placement:
      "'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end' | " +
      "'left' | 'left-start' | 'left-end' | 'right' | 'right-start' | 'right-end' = 'top'",
    trigger: "'hover' | 'focus' | 'click' = 'hover'",
    variant: "'default' | 'island' = 'default'",
    bordered: 'boolean = true',
    className: 'string?',
    style: 'style?',
    children: 'node',
  },
  propDocs: {
    title: '提示内容；换行用 \\n 或 <br>，由 CSS 的 pre-line 保留',
    placement: '气泡相对触发元素的位置，复合值（如 top-start）用连字符',
    trigger: '触发方式；hover / focus 有 100ms 延迟隐藏，click 为切换',
    variant: 'default 标准矩形；island 为海岛主题有机气泡，走 SVG clip-path',
    bordered: '是否带边框；island 开启后描边贴合有机轮廓',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
    children: '触发元素；组件在它外面包一层 trigger 节点挂事件与 aria-describedby',
  },

  keyboard: [
    'Tooltip 自身不可聚焦；trigger="focus" 时不拦截任何按键',
    'trigger="hover" 时键盘聚焦触发元素不会显示气泡',
    'trigger="click" 时 Enter / Space 触发原生 click，与鼠标点击等价',
  ],

  structure: {
    root: ['trigger', 'bubble'],
    order:
      'root > trigger（包裹触发元素）+ bubble（role=tooltip，aria-hidden 跟随可见性）；' +
      'island 变体下 bubble > islandBody（islandSvg + islandContent > content）',
    wrapper:
      'root 是 position: relative 的 inline-flex 容器，气泡绝对定位在其内，不做 portal',
  },

  decision: [
    {
      topic: '子元素的注入方式',
      verdict: '所有框架统一在触发元素外包一层 trigger span，不向子元素注入属性（**breaking**）',
      reason:
        'React 用 cloneElement 把事件与 aria-describedby 注入子元素，Vue 与 Svelte 做不到 —— ' +
        'Svelte 的 snippet 是不透明的渲染函数，拿不到可修改的 props。四框架 DOM 必须一致，' +
        '因此统一包一层 span，事件与 aria-describedby 挂在 span 上。' +
        '代价是多一层 DOM，且 React 侧不再保留子元素自身的 onMouseEnter 合并（§6.7 的事件合并规则' +
        '只对透传到根节点的属性生效）。',
      breaking: true,
    },
    {
      topic: '可见性的表达',
      verdict: 'bubble 上 data-state=open / closed，不再拼 visible 类名（**breaking**）',
      reason:
        '§5.3 / §5.7：随交互翻转的布尔状态一律 data-*。存量用 styles.visible 拼接第二个类名，' +
        '四份实现各自命名会立刻漂移。',
      breaking: true,
    },
    {
      topic: '定位的归属',
      verdict: 'placement 只决定修饰符类名，由 CSS 负责偏移；不做测量与碰撞翻转',
      reason:
        '存量两版都没有碰撞检测，位置是纯 CSS。加测量会引入 ResizeObserver、滚动监听与' +
        'SSR 首帧不确定性，收益只在边缘场景。若后续需要，作为独立能力加在 core，' +
        '而不是让四份实现各写一遍。',
      breaking: false,
    },
    {
      topic: '箭头与尾部',
      verdict: '用 CSS 伪元素绘制，不产出 arrow / tail 节点',
      reason:
        'default 变体的箭头是旋转 45° 的方块，island 变体是菱形或圆点，全部只依赖背景色与边框，' +
        '不需要 DOM 节点。与 Rate 的 splash 同一判断：契约里声明一个没有实现需要的 part，' +
        '只会让四份实现各加一个装饰 span。',
      breaking: false,
    },
    {
      topic: 'island 变体的 clip-path id',
      verdict: '每个实例用框架原生 id API（useId / createUniqueId / $props.id）生成',
      reason:
        'clipPath 的 id 必须唯一，否则同页多个 Tooltip 会互相引用到第一个定义。' +
        '§5.8 禁止 Math.random()（Vue 存量正是这么写的），改用各框架原生机制，SSR 与客户端一致。',
      breaking: false,
    },
    {
      topic: 'title 的类型',
      verdict: '保留 node，不收缩为 string',
      reason:
        '§4.4 规则 1：行为取并集。React 存量接受 ReactNode，Vue 只接受 string + 插槽。' +
        '四框架统一为 node（Svelte 用 Snippet，Vue 用 slot），内容能力以更完整的一侧为准。',
      breaking: false,
    },
  ],
});
