import { defineContract } from '../src/define.mjs';

/**
 * Background —— L0，装饰背景壁纸。
 *
 * 存量：React `animal-island-ui/src/components/Background`（19 种 type）、
 * Vue `animal-island-vue/src/components/Background`（18 种，缺 dots-gray）。
 *
 * 16 种波点 / 网格 / 针糖壁纸是纯 CSS + 内联 SVG data-URI。
 * sweet-corner 与 coffee-break 例外：它们原本内联场景图，按 §5.6 改为
 * `data-scene` + `--animal-scene-*` 变量，组件包与样式包都不带图片。
 */
export const background = defineContract({
  name: 'background',
  level: 'L0',

  parts: {
    root: 'animal-background',
  },

  props: {
    type: 'BackgroundType = default',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    type: '背景图案类型，默认奶油色波点',
    children: '背景之上渲染的内容',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  state: {
    scene: ['data-scene'],
  },

  keyboard: ['Background 不可聚焦，不参与 Tab 顺序'],

  structure: {
    root: [],
    order: 'root 只包裹 children；壁纸是 root 自身的 background',
  },

  decision: [
    {
      topic: 'dots-gray 的归属',
      verdict: '保留 dots-gray，四框架都支持（Vue 补齐）',
      reason:
        'React 有该类型（白底浅灰波点），Vue 的 types 缺。按 §4.4 规则 1 取并集，' +
        '样式从 React 版移植。',
      breaking: false,
    },
    {
      topic: '两张场景背景图的交付方式',
      verdict: '`data-scene="sweet-corner|coffee-break"` + `--animal-scene-*` 变量（**breaking**）',
      reason:
        '与 Progress 的 variant 同一处理：§5.6 要求插画零资源依赖。' +
        '两版都在组件里 import 两张 SVG，会让组件包多出几百 KB；改变量后使用方换图只改一行 CSS。',
      breaking: true,
    },
    {
      topic: 'type=default 的类名',
      verdict: '仍输出 `animal-background--default`',
      reason:
        'default 不是「无壁纸」，而是一种具体的奶油色波点壁纸。与 Card 的 color=default 不同，' +
        '这里没有「不输出修饰符」的语义可退，因此两版都输出，保留。',
      breaking: false,
    },
  ],
});
