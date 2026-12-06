import { defineContract } from '../src/define.mjs';

/**
 * Switch —— L1，开关。
 *
 * 存量：React `animal-island-ui/src/components/Switch`、
 * Vue `animal-island-vue/src/components/Switch`。
 *
 * 单一布尔值；语义是「立即生效」，因此用 role=switch + aria-checked，
 * 而不是 checkbox。loading 期间阻止切换但不卸载节点（§5.5）。
 */
export const switchContract = defineContract({
  name: 'switch',
  level: 'L1',

  parts: {
    root: 'animal-switch',
    handle: 'animal-switch__handle',
    spinner: 'animal-switch__spinner',
    inner: 'animal-switch__inner',
  },

  state: {
    checked: ['data-checked'],
    disabled: ['data-disabled'],
    loading: ['data-loading'],
  },

  props: {
    checked: 'boolean',
    defaultChecked: 'boolean = false',
    size: "'small' | 'default' = 'default'",
    disabled: 'boolean = false',
    loading: 'boolean = false',
    checkedChildren: 'node',
    unCheckedChildren: 'node',
    onChange: 'callback?',
    ariaLabel: 'string?',
    ariaLabelledby: 'string?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    checked: '是否选中（受控）',
    defaultChecked: '默认是否选中',
    size: '尺寸',
    disabled: '禁用',
    loading: '加载状态',
    checkedChildren: '选中时文案',
    unCheckedChildren: '未选中时文案',
    onChange: '变化回调',
    ariaLabel: '开关的无障碍名称；开关没有可见文字时必须给，否则屏幕阅读器读不出它是什么',
    ariaLabelledby: '指向外部可见标题的 id；与 ariaLabel 二选一',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: [
    'Space and Enter toggle the switch',
    'A disabled or loading switch does not toggle and is not focusable when disabled',
  ],

  structure: {
    root: ['handle', 'inner'],
    order: 'root（button role=switch）> handle > spinner（仅 loading）+ inner',
    wrapper: 'root 是原生 button，aria-checked 反映状态，aria-busy 反映 loading',
  },

  decision: [
    {
      topic: 'role=switch 而非 checkbox',
      verdict: 'root 使用 `role="switch"` + `aria-checked`',
      reason: '开关是「立即生效」的二元状态，与需要提交的多选框语义不同（§5.5）。',
      breaking: false,
    },
    {
      topic: 'loading 的交互',
      verdict: 'loading 期间点击与按键都不切换，但节点保持可聚焦前状态',
      reason:
        '两版存量都在 handleClick 里同时挡掉 disabled 与 loading。' +
        'loading 不设置 disabled 属性，避免焦点在切换中被浏览器丢弃。',
      breaking: false,
    },
    {
      topic: '尺寸取值',
      verdict: "`'small' | 'default'`，不是 small/middle/large",
      reason: '两版存量都只有两档，且第二档叫 default；按 §4.4 取并集后保持原样。',
      breaking: false,
    },
  ],
});
