import { defineContract } from '../src/define.mjs';

/**
 * Badge —— L0，纯 props 渲染的角标。
 *
 * 存量：React `animal-island-ui/src/components/Badge`（CSS Modules）、
 * Vue `animal-island-vue/src/components/Badge`（`animal-badge` BEM）。
 * 两版逻辑同源，差异集中在 count 的取值类型与 title 的归属，按 §4.4 取并集。
 */
export const badge = defineContract({
  name: 'badge',
  level: 'L0',

  parts: {
    root: 'animal-badge',
    indicator: 'animal-badge__indicator',
  },

  state: {
    standalone: ['data-standalone'],
    dot: ['data-dot'],
  },

  props: {
    count: 'node',
    overflowCount: 'number = 99',
    showZero: 'boolean = false',
    dot: 'boolean = false',
    size: "'small' | 'medium' = 'medium'",
    color: "'app-red' | 'app-pink' | 'app-orange' | 'app-yellow' | 'app-teal' | 'app-green' | 'app-blue' | 'purple' | 'lime-green' | 'yellow-green' | 'brown' | 'warm-peach-pink' = 'app-red'",
    title: 'string?',
    children: 'node',
  },
  propDocs: {
    count: '展示的内容：数字 / 字符串，或任意节点',
    overflowCount: '展示封顶的数字值，超过时显示为 `${overflowCount}+`',
    showZero: '数值为 0 时是否展示',
    dot: '不展示数字，只展示一个小圆点',
    size: '尺寸，仅对数字角标生效（dot 尺寸固定）',
    color: '颜色，与 Card / Tag 调色板一致',
    title: '角标的原生 tooltip；缺省时用未封顶的真实数值',
    children: '徽标包裹的元素；不传即为独立使用',
  },


  keyboard: ['Badge 不可聚焦，自身不响应键盘', 'children 内部的焦点顺序不受角标影响'],

  structure: {
    root: ['indicator'],
    order: 'children 先渲染，indicator 作为最后一个子节点追加',
  },

  decision: [
    {
      topic: 'count 的取值类型',
      verdict: '契约声明 node；React 直接渲染任意节点，Vue/Solid/Svelte 另有 count 插槽/snippet 承载富内容',
      reason:
        '两版能力是交叉的：React 的 count 接受 ReactNode（图标等），Vue 的 count 只接受 string | number，' +
        '富内容走 #count 插槽。按 §4.4 行为取并集：简写值统一走 count prop（字符串/数字），' +
        '富内容各框架用本家插槽机制，产物 DOM 一致。',
      breaking: false,
    },
    {
      topic: 'dot 与 standalone 的表达',
      verdict: '用 data-dot / data-standalone（存在即真），不再输出 --dot / --standalone 类名',
      reason:
        'PORTING-PLAN §5.3 规定布尔状态一律 data-*、§5.7 禁止用类名切换状态。' +
        'Vue 存量的 --dot / --standalone 属于状态类名，迁移后样式改由 data-* 驱动（breaking）。' +
        '与 Button 的 data-loading / data-disabled 保持同一套写法。',
      breaking: true,
    },
    {
      topic: 'circle 仍为修饰符',
      verdict: '保持 animal-badge--circle 修饰符',
      reason:
        'circle 不是可开关的状态，而是由 count 位数与全角判定派生出的几何修饰符，' +
        '与 --small / --color-* 同类。样式里用它锁死 width == height。',
      breaking: false,
    },
    {
      topic: 'title 的归属',
      verdict: 'title 是 Badge 的 prop，落在 indicator 上，不透传到根元素',
      reason:
        '两版都把原生 tooltip 放在角标元素上；若同时透传到根元素会出现两个 tooltip。' +
        '未显式传 title 时用未封顶的真实数值作提示（100 显示为 99+，提示仍是 100）。',
      breaking: false,
    },
    {
      topic: '空内容的判定',
      verdict: 'null / undefined / 空白字符串都视为无内容，不渲染 indicator',
      reason:
        '两版已一致。显式 count 为空字符串时若仍渲染会得到一个空心胶囊；' +
        '数值 0 在 showZero=false 时同样隐藏。count 插槽存在时不参与空值判定。',
      breaking: false,
    },
    {
      topic: '独立使用',
      verdict: '不传 children 时 root 输出 data-standalone，indicator 回到正常文档流',
      reason:
        '没有覆盖目标时角标不应相对某个空盒子绝对定位。React 与 Vue 都用类名表达同一语义，' +
        '这里只把类名换成 data-*，行为不变。',
      breaking: false,
    },
  ],
});
