import { defineContract } from '../src/define.mjs';

/**
 * Divider —— L0，装饰分隔线。
 *
 * 存量：React `animal-island-ui/src/components/Divider`（6 种 type + icon 模式 + Wave）、
 * Vue `animal-island-vue/src/components/Divider`（5 种 type + icon 模式，无 ocean-wave）。
 *
 * 样式全部是纯 CSS / 内联 SVG data-URI，不含图片资源（§5.6）。
 */
export const divider = defineContract({
  name: 'divider',
  level: 'L0',

  parts: {
    root: 'animal-divider',
    iconCycle: 'animal-divider__icon-cycle',
    iconGap: 'animal-divider__icon-gap',
    iconLine: 'animal-divider__icon-line',
    wave: 'animal-divider__wave',
  },

  props: {
    type: "'dashed-brown' | 'thin' | 'hairline' | 'wave-yellow' | 'squiggle' | 'ocean-wave' = 'dashed-brown'",
    animated: 'boolean = true',
    icon: 'node',
    iconSize: 'number = 24',
    iconGap: 'number = 8',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    type: '分隔线类型（type 与 icon 二选一，icon 优先）',
    animated: '是否播放海浪动画，仅 type="ocean-wave" 生效，默认 true',
    icon: '图标节点；传入时渲染「图标 + 连接线」铺满整行',
    iconSize: '图标占位宽度（px），用于计算循环节奏',
    iconGap: '相邻图标之间的连接线长度（px）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  state: {
    icon: ['data-icon'],
  },

  keyboard: ['Divider 不可聚焦，不参与 Tab 顺序'],

  structure: {
    root: ['wave'],
    order:
      'icon 模式：root > iconCycle（重复 N 次，N 由容器宽度决定）> icon + iconGap > iconLine；' +
      '非 icon 模式：root 只承载背景，ocean-wave 时额外渲染 wave',
    wrapper: 'wave 是绝对定位的装饰层，aria-hidden',
  },

  decision: [
    {
      topic: 'ocean-wave 与 animated',
      verdict: '保留 React 独有的 ocean-wave 与 animated，四框架补齐',
      reason:
        '按 §4.4 规则 1 行为取并集：Vue 侧缺这两个能力，补齐而非删除。' +
        'animated 只对 ocean-wave 生效，关闭后保留静态波形。',
      breaking: false,
    },
    {
      topic: 'icon 模式的 DOM 与测量',
      verdict: 'root 带 `data-icon`；循环次数由 core 的 `iconCycles(width, iconSize, iconGap)` 计算',
      reason:
        'icon 模式不是一种视觉变体，而是「有/无 icon」的二态结构差，因此用 data-icon 表达，' +
        '样式据此切到 flex 布局。测量逻辑（容器宽度 ÷ 周期，至少 1）在四框架里必须同一算式，' +
        '放 core 只写一遍；各框架只负责自己的尺寸观测（ResizeObserver）。',
      breaking: false,
    },
    {
      topic: 'icon 的传入方式',
      verdict: '契约声明 node：React/Solid 传节点，Vue 传组件，Svelte 传 snippet',
      reason:
        '与 Badge 的 count 同理。Vue 存量收的是组件（`<component :is="icon" />`），' +
        'Svelte 的 snippet 无法用组件表达；三者最终渲染结果一致，DOM 契约不受影响。',
      breaking: false,
    },
    {
      topic: 'wave 的 part 归属',
      verdict: 'wave 是本组件的 part（`animal-divider__wave`），不单独出 `animal-wave` 类名',
      reason:
        '契约校验要求 part 类名以 `animal-<block>__` 开头，共享的全局类名会让 Divider 与 Progress ' +
        '互相依赖对方的类名。样式层用 Less mixin 复用同一份海浪规则，各有各的类名。',
      breaking: false,
    },
  ],
});
