import { defineContract } from '../src/define.mjs';

/**
 * Radio —— L1，单选框组。
 *
 * 存量：React `animal-island-ui/src/components/Radio`、
 * Vue `animal-island-vue/src/components/Radio`。
 *
 * 一组单选共用同一个值；整组是一个原生 radio group（同 name），
 * 方向键在组内移动并立即选中（§5.5）。
 */
export const radio = defineContract({
  name: 'radio',
  level: 'L1',

  parts: {
    root: 'animal-radio',
    item: 'animal-radio__item',
    input: 'animal-radio__input',
    dot: 'animal-radio__dot',
    label: 'animal-radio__label',
  },

  state: {
    checked: ['data-checked'],
    disabled: ['data-disabled'],
  },

  props: {
    value: 'string | number',
    defaultValue: 'string | number',
    options: 'RadioOption[]',
    size: "'small' | 'middle' | 'large' = 'middle'",
    disabled: 'boolean = false',
    direction: "'horizontal' | 'vertical' = 'horizontal'",
    onChange: 'callback?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '选中的值（受控）',
    defaultValue: '默认选中的值',
    options: '选项列表',
    size: '尺寸',
    disabled: '禁用整组',
    direction: '布局方向',
    onChange: '变化回调',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: [
    'ArrowRight / ArrowDown selects the next option and wraps at the end',
    'ArrowLeft / ArrowUp selects the previous option and wraps at the start',
    'Space selects the focused option',
    'Only the checked radio is in the Tab sequence (roving tabindex)',
  ],

  structure: {
    root: ['item'],
    order: 'root（role=radiogroup）> item（label）> input + dot + label；同组 input 共享 name',
    wrapper: 'input 视觉隐藏但保留在无障碍树内，圆点由 dot 绘制',
  },

  decision: [
    {
      topic: 'roving tabindex',
      verdict: '整组只有一个 radio 在 Tab 序列里；未选中时是第一项',
      reason:
        '原生 radio group 的既有行为：Tab 进入组，方向键在组内移动。' +
        '四个框架必须一致，否则键盘用户在不同框架下遇到不同的焦点模型。',
      breaking: false,
    },
    {
      topic: '方向键是否立即选中',
      verdict: '立即选中并触发 onChange',
      reason: '与原生 radio 一致；两版存量都如此。',
      breaking: false,
    },
    {
      topic: '选中扩散动画的实现方式',
      verdict: '纯 CSS 动画，不加 splash 节点',
      reason:
        '上游用一个绝对定位的 span 承载扩散。这里改成挂在 input 上的 box-shadow —— ' +
        '视觉效果一致，但四份实现不必各自维护一个只为装饰存在的节点，' +
        '契约的 parts 里也不必为它留位置（与 Rate 的同类裁决一致）。' +
        '动画由 `data-checked` 的匹配 / 取消驱动：选中时播放一次，取消后选择器不再匹配，' +
        '再次选中会重新播放。`prefers-reduced-motion: reduce` 下关闭。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict: '`data-checked` / `data-disabled`',
      reason: '§5.3 / §5.7：布尔状态走 data-*；尺寸与方向仍是修饰符。',
      breaking: false,
    },
  ],
});
