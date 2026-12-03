import { defineContract } from '../src/define.mjs';

/**
 * Card —— L0，卡片容器。
 *
 * 存量：React `animal-island-ui/src/components/Card`、Vue `animal-island-vue/src/components/Card`。
 * 背景色板与 Tag / Badge / Title 同源；pattern 是同一色板的点阵花纹。
 */
export const card = defineContract({
  name: 'card',
  level: 'L0',

  parts: {
    root: 'animal-card',
  },

  state: {
    hoverable: ['data-hoverable'],
  },

  props: {
    type: "'default' | 'dashed' = 'default'",
    color: 'CardColor = default',
    pattern: 'CardPattern = none',
    hoverable: 'boolean = false',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    type: '卡片类型',
    color: '背景颜色',
    pattern: '背景点阵花纹',
    hoverable: 'hover 效果（cursor pointer + translateY），默认 false',
    children: '卡片内容',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: ['Card 默认不可聚焦；hoverable 只改变视觉，不改变 Tab 顺序'],

  structure: {
    root: [],
    order: 'root 只包裹 children，不插入额外元素',
  },

  decision: [
    {
      topic: 'color / pattern 的类名',
      verdict: '`--color-<name>` 与 `--pattern-<name>`；color=default 不加颜色类名',
      reason:
        'Vue 存量对 default 也输出 `--color-default`，但该修饰符在样式里没有对应规则' +
        '（默认背景挂在 `--default` 上）。去掉后类名集合更短，且四框架容易对齐。',
      breaking: false,
    },
    {
      topic: 'hoverable 的表达',
      verdict: '`data-hoverable`（存在即真），不再输出 `--hoverable` 类名（**breaking**）',
      reason: '§5.3 / §5.7：布尔状态走 data-*。',
      breaking: true,
    },
    {
      topic: 'pattern 与 color 同时给出',
      verdict: '两者都输出，pattern 的规则写在 color 之后，视觉上以 pattern 为准',
      reason:
        '两版都是这个优先级（CSS 源序）。契约不改行为，只把「后写者胜」固化成 spec 断言，' +
        '避免以后某个框架调整顺序导致四份实现不一致。',
      breaking: false,
    },
  ],
});
