import { defineContract } from '../src/define.mjs';

/**
 * Footer —— L0，页脚版权行。
 *
 * 存量：React `animal-island-ui/src/components/Footer`（CSS Modules）、
 * Vue `animal-island-vue/src/components/Footer`（`animal-footer`）。
 * 两版结构一致：单个 `<footer>`，内容是 `© {year} {text}`。
 */
export const footer = defineContract({
  name: 'footer',
  level: 'L0',

  parts: {
    root: 'animal-footer',
  },

  props: {
    text: "string = 'All Rights Reserved.'",
    year: 'number?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    text: '版权文案，默认 `All Rights Reserved.`',
    year: '年份，默认取当前年份',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: ['Footer 不可聚焦，不参与 Tab 顺序'],

  structure: {
    root: [],
    order: 'root 只包含文本：`© {year} {text}`，不插入额外元素',
  },

  decision: [
    {
      topic: 'year 的默认值',
      verdict: '不传时取 `new Date().getFullYear()`，与两版一致',
      reason:
        '年份只在使用方不传时由运行时钟决定，一年才变一次，不构成 SSR 水合风险' +
        '（同一年内服务端与客户端结果相同）。需要确定性渲染时使用方传 year。',
      breaking: false,
    },
    {
      topic: '根元素锚点',
      verdict: 'root 输出 `data-part="root"`',
      reason: '契约要求四框架 DOM 逐字一致（§7），Vue 存量没有 data-part，一并补上。',
      breaking: false,
    },
  ],
});
