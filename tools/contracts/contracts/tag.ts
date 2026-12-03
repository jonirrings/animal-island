import { defineContract } from '../src/define.mjs';

/**
 * Tag —— L0，标签。
 *
 * 存量：React `animal-island-ui/src/components/Tag`、Vue `animal-island-vue/src/components/Tag`。
 * 两版色板与 Card / Badge 同源（13 种 color）。
 */
export const tag = defineContract({
  name: 'tag',
  level: 'L0',

  parts: {
    root: 'animal-tag',
    text: 'animal-tag__text',
    close: 'animal-tag__close',
  },

  state: {
    disabled: ['data-disabled'],
    interactive: ['data-interactive'],
  },

  props: {
    size: "'small' | 'medium' | 'large' = 'medium'",
    variant: "'solid' | 'outlined' | 'dashed' | 'soft' = 'soft'",
    color: 'TagColor = default',
    closable: 'boolean = false',
    disabled: 'boolean = false',
    onClick: 'callback?',
    onClose: 'callback?',
    messages: 'DeepPartial<Messages.tag>?',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    size: '尺寸',
    variant: '风格变体：solid 填充、outlined 描边、dashed 虚线、soft 柔和',
    color: '颜色，与 Card / Badge 同色板',
    closable: '是否可关闭',
    disabled: '禁用状态',
    onClick: '点击回调，传入后标签可点击',
    onClose: '关闭回调',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    children: '标签文字',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  messages: {
    closeAria: '关闭',
  },

  keyboard: [
    'onClick 存在时 root 可聚焦（tabindex=0，role=button）',
    'Enter / Space 触发 onClick',
    'close 按钮是原生 button，Enter / Space 关闭',
  ],

  structure: {
    root: ['text', 'close'],
    order: 'text 在前，close 按钮在后且仅在 closable 时渲染',
  },

  decision: [
    {
      topic: '颜色类名的写法',
      verdict: '`animal-tag--color-<name>`，去掉 `--colored` 与 `__color--x`（**breaking**）',
      reason:
        'Vue 存量用 `animal-tag--<color>` + `animal-tag--colored` 两个类名，React 用哈希。' +
        '统一成 `--color-<name>`（与 Badge / Title 一致），只留一个修饰符，样式按 ' +
        '`&--color-x.animal-tag--solid` 组合选择。',
      breaking: true,
    },
    {
      topic: 'disabled / interactive 的表达',
      verdict: '`data-disabled` / `data-interactive`（**breaking**）',
      reason: '§5.3 / §5.7：布尔状态走 data-*。Vue 存量的 `--disabled` / `--clickable` 迁移时改名。',
      breaking: true,
    },
    {
      topic: '关闭按钮的 aria-label',
      verdict: '取 messages 的 `tag.closeAria`，默认「关闭」',
      reason:
        '存量硬编码英文 "close"，在中文界面里读屏会中英混杂。这是 messages 的真实消费点，' +
        '与 §6.6 的三层覆盖（prop → LocaleProvider → 内置默认值）一致。',
      breaking: false,
    },
    {
      topic: 'onClick 与键盘',
      verdict: '有 onClick 时 root 加 role="button" 与 tabindex=0，Enter / Space 触发',
      reason: '两版一致。可点击的 span 必须补齐键盘等价路径，否则不满足无障碍基线。',
      breaking: false,
    },
  ],
});
