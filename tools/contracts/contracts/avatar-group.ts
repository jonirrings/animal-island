import { defineContract } from '../src/define.mjs';

/**
 * AvatarGroup —— L1，头像组。
 *
 * 存量：React `Avatar.Group`（静态属性）、Vue `AvatarGroup.vue`（独立导出）。
 * 行为一致：叠加展示，超出 maxCount 折叠为 `+N`；组级 size / shape 下发给子 Avatar。
 */
export const avatarGroup = defineContract({
  name: 'avatar-group',
  level: 'L1',

  parts: {
    root: 'animal-avatar-group',
    more: 'animal-avatar-group__more',
  },

  props: {
    maxCount: 'number',
    maxStyle: 'style?',
    size: "'small' | 'middle' | 'large' | number",
    shape: "'circle' | 'square'",
    gap: 'number = 8',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    maxCount: '最多显示的个数，超出折叠为 +N',
    maxStyle: '折叠项的自定义样式',
    size: '组级尺寸，子级未指定时生效',
    shape: '组级形状，子级未指定时生效',
    gap: '叠放间距',
    children: '子 Avatar 列表，超出 maxCount 折叠为 +N',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: ['AvatarGroup 不可聚焦；子头像的焦点顺序不变'],

  structure: {
    root: ['more'],
    order: '按 children 顺序渲染前 maxCount 个子头像，末尾按需追加 more（+N）',
  },

  decision: [
    {
      topic: '导出的形态',
      verdict: '独立导出 `AvatarGroup`；React 侧同时保留 `Avatar.Group` 静态属性',
      reason:
        'Vue 是独立导出，React 是静态属性。四框架统一出名 `AvatarGroup`，' +
        'React 额外挂一个静态属性只为兼容存量写法，不增加实现。',
      breaking: false,
    },
    {
      topic: '组级 size / shape 的下发方式',
      verdict: '契约只声明「子级未显式指定时生效」，下发机制各框架自选',
      reason:
        'React 能用 cloneElement（但会覆盖子元素自身的 props 处理），Vue/Solid/Svelte 用 ' +
        'provide/inject 或 context。机制不同但可观察行为一致：子级显式 props 永远优先。',
      breaking: false,
    },
    {
      topic: '叠放间距',
      verdict: '`--avatar-group-gap` 变量，由 gap prop 写入内联样式',
      reason:
        '间距同时用于负 margin（叠放）与 z-index 阶梯，写成一个变量后使用方也能覆盖。' +
        '与 Vue 存量一致。',
      breaking: false,
    },
    {
      topic: 'Svelte 的子项传法',
      verdict: 'Svelte 用 `items: Snippet[]` 数组，其余三框架用 children',
      reason:
        'Svelte 的 snippet 不透明：组件内既数不出子节点个数，也切不了片，' +
        '而「只渲染前 maxCount 个」必须在渲染前决定。' +
        '显式数组是唯一能在渲染前切片的形式；DOM 与折叠行为与其余三框架一致，' +
        '只是传参方式按框架惯例（§6.3 对 messages 也是这个态度）。',
      breaking: false,
    },
    {
      topic: '折叠项的类名',
      verdict: '`animal-avatar-group__more`',
      reason: 'Vue 存量已是该名；React 用的是哈希类名，迁移到公开类名。',
      breaking: false,
    },
  ],
});
