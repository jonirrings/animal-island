import { defineContract } from '../src/define.mjs';

/**
 * Collapse —— L1 试点，验证受控/非受控、data-state、键盘（PORTING-PLAN §9 P0）。
 *
 * 存量：React `animal-island-ui/src/components/Collapse`（仅非受控 defaultExpanded）、
 * Vue `animal-island-vue/src/components/Collapse`（受控 expanded + defaultExpanded，
 * emit update:expanded / change）。
 *
 * 注意：PORTING-PLAN §4.3 的示例草案写的是 open / defaultOpen / accordion，
 * 与两版存量都不符；按 §4.4 规则 1（行为取并集）与规则 3（命名以 React 为准）重新裁决，
 * 见 decision。
 */
export const collapse = defineContract({
  name: 'collapse',
  level: 'L1',

  parts: {
    root: 'animal-collapse',
    header: 'animal-collapse__header',
    icon: 'animal-collapse__icon',
    title: 'animal-collapse__title',
    decoration: 'animal-collapse__decoration',
    panel: 'animal-collapse__panel',
    content: 'animal-collapse__content',
  },

  state: {
    expanded: ['data-state=open', 'data-state=closed'],
    disabled: ['data-disabled'],
  },

  props: {
    question: 'node',
    answer: 'node',
    expanded: 'boolean?',
    defaultExpanded: 'boolean = false',
    disabled: 'boolean = false',
    onExpandedChange: 'callback?',
  },
  propDocs: {
    question: '问题标题',
    answer: '答案内容',
    expanded: '受控展开态；提供时忽略内部状态',
    defaultExpanded: '非受控初值',
    disabled: '禁用后不可展开',
    onExpandedChange: '展开态变化。语义是「值变了」，不是 DOM change 事件',
  },


  keyboard: [
    'Enter / Space on header toggles expanded state',
    'Tab moves focus from header to the next focusable element',
    'disabled header is not focusable and does not toggle',
  ],

  structure: {
    root: ['header', 'panel'],
    panel: ['content'],
    order: 'header before panel; panel carries role="region" and aria-labelledby=header id',
  },

  decision: [
    {
      topic: '受控 prop 命名',
      verdict: '受控用 expanded + onExpandedChange，非受控用 defaultExpanded',
      reason:
        'PORTING-PLAN §4.3 草案写 open / defaultOpen / accordion，但 React 版是 defaultExpanded（无受控），' +
        'Vue 版是 expanded + defaultExpanded。按 §4.4 规则 3 命名以 React 为准，React 的 defaultExpanded 保留；' +
        '按规则 1 行为取并集，吸收 Vue 的受控 expanded。open/defaultOpen 两版都不存在，不引入。',
      breaking: false,
    },
    {
      topic: 'accordion prop',
      verdict: '不提供 accordion',
      reason:
        'Collapse 是单卡片组件（root 就是一张卡片），没有"一组卡片只开一个"的容器语义。' +
        'accordion 需要组合容器，属于另一个组件，P0 不引入无落点的开关（§4.4 规则 2：props 取最小充分集）。',
      breaking: false,
    },
    {
      topic: 'parts 层级',
      verdict: 'root > header + panel > content，共七个 part',
      reason:
        'PORTING-PLAN §4.3 草案只列 root / header / content 三个 part，但两版实现都有中间的动画层：' +
        'React 是 answerWrapper > answerContent，Vue 是 panel > content，且 panel 承载 role="region" ' +
        '与 height 动画。少列这一层会导致契约测试无法定位 aria-labelledby 的宿主。',
      breaking: false,
    },
    {
      topic: '内置文案',
      verdict: '不声明 messages',
      reason:
        'header 内是使用方传入的 question 文本，图标为 aria-hidden，展开态用 aria-expanded 表达而不是' +
        '文本。PORTING-PLAN §4.3 草案里的 expand / collapse 文案在两版实现中都不存在，不凭空新增。',
      breaking: false,
    },
    {
      topic: '展开态类名',
      verdict: '不输出 animal-collapse--expanded，状态只走 data-state',
      reason:
        'Vue 版用 animal-collapse--expanded 表达展开态，§5.3/§5.7 要求状态一律 data-*。' +
        '样式包改写为 [data-state="open"] 选择器。',
      breaking: true,
    },
  ],
});
