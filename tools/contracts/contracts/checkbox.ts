import { defineContract } from '../src/define.mjs';

/**
 * Checkbox —— L1，多选框组。
 *
 * 存量：React `animal-island-ui/src/components/Checkbox`、
 * Vue `animal-island-vue/src/components/Checkbox`。
 *
 * 一组选项共用一个受控值数组；结构是 label > input + 装饰盒 + 文案，
 * 原生 input 承担可访问性与键盘行为（§5.5）。
 */
export const checkbox = defineContract({
  name: 'checkbox',
  level: 'L1',

  parts: {
    root: 'animal-checkbox',
    item: 'animal-checkbox__item',
    input: 'animal-checkbox__input',
    box: 'animal-checkbox__box',
    mark: 'animal-checkbox__mark',
    label: 'animal-checkbox__label',
  },

  state: {
    checked: ['data-checked'],
    disabled: ['data-disabled'],
  },

  props: {
    value: '(string | number)[]',
    defaultValue: '(string | number)[] = []',
    options: 'CheckboxOption[]',
    size: "'small' | 'middle' | 'large' = 'middle'",
    disabled: 'boolean = false',
    direction: "'horizontal' | 'vertical' = 'horizontal'",
    onChange: 'callback?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '选中的值列表（受控）',
    defaultValue: '默认选中的值列表',
    options: '选项列表',
    size: '尺寸',
    disabled: '禁用整组',
    direction: '布局方向',
    onChange: '变化回调，参数是变更后的完整值列表',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: [
    'Space toggles the focused checkbox',
    'Tab moves between checkboxes in DOM order',
  ],

  structure: {
    root: ['item'],
    order:
      'root（role=group）> item（label）> input + box > mark + label；' +
      'checked / disabled 同时落在 item 与 input 上',
    wrapper: 'input 视觉隐藏但保留在无障碍树内，check 由 box 的兄弟 svg 绘制',
  },

  decision: [
    {
      topic: '受控 / 非受控',
      verdict: '`value` 给定即受控，否则用 `defaultValue` 起步',
      reason: '与 Input / Tabs 一致的受控解析（core 的 isControlled / resolveValue）。',
      breaking: false,
    },
    {
      topic: '单个选项的禁用',
      verdict: '选项级 `disabled` 与组级 `disabled` 取或',
      reason: '选项级禁用只影响自身，组级禁用是整体关闭，两者语义不冲突。',
      breaking: false,
    },
    {
      topic: '勾选扩散动画的实现方式',
      verdict: '纯 CSS 动画，不加 splash 节点',
      reason:
        '上游用一个绝对定位的 span 承载扩散。这里改成挂在 input 上的 box-shadow（0.6s，forwards 与上游一致，否则扩散会被截断）—— ' +
        '视觉效果一致，但四份实现不必各自维护一个只为装饰存在的节点，' +
        '契约的 parts 里也不必为它留位置（与 Rate 的同类裁决一致）。' +
        '动画由 `data-checked` 的匹配 / 取消驱动：选中时播放一次，取消后选择器不再匹配，' +
        '再次选中会重新播放。`prefers-reduced-motion: reduce` 下关闭。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict: '`data-checked` / `data-disabled`，不输出 `--checked` 类名',
      reason: '§5.3 / §5.7：布尔状态走 data-*；尺寸与方向仍是修饰符（`--small`、`--vertical`）。',
      breaking: false,
    },
  ],
});
