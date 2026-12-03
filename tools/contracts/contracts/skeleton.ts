import { defineContract } from '../src/define.mjs';

/**
 * Skeleton —— L0，骨架屏占位。
 *
 * 存量：React `animal-island-ui/src/components/Skeleton`（含 Button / Input / Avatar 三个预设）、
 * Vue `animal-island-vue/src/components/Skeleton`（同四件套）。
 *
 * 四个导出共用一个 block：它们是同一套占位视觉的不同预设，类名统一到 `animal-skeleton`。
 */
export const skeleton = defineContract({
  name: 'skeleton',
  level: 'L0',

  parts: {
    root: 'animal-skeleton',
    line: 'animal-skeleton__line',
  },

  state: {
    active: ['data-active'],
  },

  props: {
    loading: 'boolean = true',
    variant: "'text' | 'circle' | 'rect' | 'paragraph' = 'text'",
    active: 'boolean = true',
    rows: 'number = 3',
    width: 'number | string',
    rowWidths: '(number | string)[]',
    widthValue: 'number | string',
    heightValue: 'number | string',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    loading: '是否显示骨架屏（false 时直接渲染 children）',
    variant: '骨架屏变体',
    active: '是否启用流光动画',
    rows: '行数（paragraph 模式有效）',
    width: '宽度（text 模式有效）',
    rowWidths: '每行宽度（paragraph 模式有效）',
    widthValue: '宽高（circle / rect 模式有效）',
    heightValue: 'rect / circle 变体的高度',
    children: 'loading 结束时替换显示的内容',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: ['Skeleton 不可聚焦，不参与 Tab 顺序'],

  structure: {
    root: ['line'],
    order:
      'paragraph 变体在 root 内渲染 rows 个 line；其余变体 root 为空；' +
      'loading=false 且传了 children 时整个骨架不渲染，直接输出 children',
  },

  decision: [
    {
      topic: '变体类名的写法',
      verdict: '`animal-skeleton--text/circle/rect/paragraph`（**breaking**）',
      reason:
        'Vue 存量是 `animal-skeleton--vt-text`，`vt-` 是 CSS Modules 时代的残余前缀，' +
        '在 BEM 里没有语义。改为直接以变体名作修饰符，与 Button 的 `--primary` 一致。',
      breaking: true,
    },
    {
      topic: 'active 的表达',
      verdict: '`data-active`（存在即真），不再输出 `--active` 类名（**breaking**）',
      reason: 'PORTING-PLAN §5.3 / §5.7：动画开关是布尔状态，走 data-*。',
      breaking: true,
    },
    {
      topic: '三个预设组件的类名',
      verdict: '`animal-skeleton--btn` / `--input` / `--avatar`，共用 `animal-skeleton` block',
      reason:
        'Button/Input/Avatar 骨架只是同一视觉的不同尺寸预设，视觉与动画完全相同。' +
        'React 存量给 Button 加了 `skeleton-btn` 独立类，Vue 无对应；统一成 block 修饰符后' +
        '四框架的类名集合可以逐字对齐。',
      breaking: false,
    },
    {
      topic: '宽高的表达',
      verdict: '内联 style 承载 width / height',
      reason:
        '宽高由 props 直接驱动（数字或百分比字符串），属于 §5.7 允许的「动态几何」，' +
        '与进度宽度同类。写成 CSS 变量再覆盖反而要拼字符串，且无法表达百分比 + 数字混用。',
      breaking: false,
    },
  ],
});
