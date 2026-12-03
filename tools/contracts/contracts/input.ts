import { defineContract } from '../src/define.mjs';

/**
 * Input —— L1，输入框。
 *
 * 存量：React `animal-island-ui/src/components/Input`（受控/非受控 + 清除）、
 * Vue `animal-island-vue/src/components/Input`（v-model）。
 *
 * 受控语义按 §6.3 归一：React/Solid 用 `value` + `onChange`，Vue 用 `v-model`，
 * Svelte 用 `bind:value`；四者的非受控初值都是 `defaultValue`。
 */
export const input = defineContract({
  name: 'input',
  level: 'L1',

  parts: {
    root: 'animal-input',
    prefix: 'animal-input__prefix',
    input: 'animal-input__inner',
    clear: 'animal-input__clear',
    suffix: 'animal-input__suffix',
  },

  state: {
    disabled: ['data-disabled'],
    shadow: ['data-shadow'],
    error: ['data-status=error'],
    warning: ['data-status=warning'],
  },

  props: {
    value: 'string',
    defaultValue: 'string = ""',
    size: "'small' | 'middle' | 'large' = 'middle'",
    prefix: 'node',
    suffix: 'node',
    allowClear: 'boolean = false',
    status: "'error' | 'warning'",
    shadow: 'boolean = false',
    disabled: 'boolean = false',
    placeholder: 'string',
    type: 'string = "text"',
    readonly: 'boolean = false',
    maxLength: 'number',
    messages: 'DeepPartial<Messages.input>?',
    onChange: 'callback?',
    onClear: 'callback?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '受控值；不传即为非受控',
    defaultValue: '非受控初值',
    size: '尺寸',
    prefix: '前缀内容',
    suffix: '后缀内容',
    allowClear: '允许清除',
    status: '校验状态',
    shadow: '显示底部投影',
    disabled: '禁用输入框',
    placeholder: '占位提示',
    type: '原生 input type',
    readonly: '只读；可聚焦但不可编辑',
    maxLength: '最大输入长度',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    onChange: '值变化；语义是「值变了」，不是 DOM change 事件',
    onClear: '清除回调',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  messages: {
    clearAria: '清除',
  },

  keyboard: [
    'Tab 聚焦到 input；清除按钮是原生 button，可单独 Tab 到并用 Enter / Space 触发',
    '清除后 input 保持焦点，值变为空字符串',
    '禁用时 input 与清除按钮都不可聚焦',
  ],

  structure: {
    root: ['prefix', 'input', 'clear', 'suffix'],
    order: 'prefix、input、clear、suffix 依次渲染；clear 仅在 allowClear 且非空且非禁用时存在',
  },

  decision: [
    {
      topic: '受控与非受控的命名',
      verdict: '契约用 value + defaultValue + onChange；Vue 额外提供 v-model',
      reason:
        '§6.3 的映射表：React/Solid 用 value，Vue 用 defineModel，Svelte 用 bind:value。' +
        'Vue 的 modelValue 是 v-model 的产物，不算命名冲突；四者在 core 层是同一套解析。',
      breaking: false,
    },
    {
      topic: '清除按钮的无障碍名',
      verdict: '取 messages 的 `input.clearAria`，默认「清除」',
      reason:
        '两版都硬编码这个字符串。抽到 messages 后使用方可以覆盖，符合 §6.6；' +
        'React 的 prop 名 `clearAriaLabel` 保留为 Vue/Svelte 的兼容别名不再是必要项——' +
        '统一走 messages 一层，避免「prop 与 messages 两套覆盖」并存。',
      breaking: true,
    },
    {
      topic: 'shadow 的表达',
      verdict: '`data-shadow`（存在即真），不再输出 `--no-shadow` 类名（**breaking**）',
      reason:
        'React 存量用「默认加 --no-shadow 类」的反向表达，Vue 用 `--shadow` 正向表达。' +
        '统一为正向 data-* 后语义与 prop 一致（shadow=true 才有阴影）。',
      breaking: true,
    },
    {
      topic: 'status 的 DOM 表达',
      verdict: '`data-status="error|warning"` + error 时 `aria-invalid="true"`',
      reason:
        '状态不是可切换的布尔量，而是三态枚举，因此用带值的 data-*（与 §5.3 的 data-state 同类）。' +
        'aria-invalid 只在 error 时给，warning 不是「无效」。',
      breaking: false,
    },
    {
      topic: '清除后的事件派发',
      verdict: '清除后派发真实 input 事件，走与用户输入同一条变更通道',
      reason:
        '两版都这么做（Vue 用原生 setter + dispatchEvent，React 同理），因为手搓假事件会丢掉 ' +
        'target 与 preventDefault。四框架统一：清除 = 设值为空 + 走一次正常的变更。',
      breaking: false,
    },
  ],
});
