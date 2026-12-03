import { defineContract } from '../src/define.mjs';

/**
 * Avatar —— L1，头像。
 *
 * 存量：React `animal-island-ui/src/components/Avatar`、
 * Vue `animal-island-vue/src/components/Avatar`（另有 AvatarGroup）。
 *
 * 有三种内容形态，按优先级回退：图片 → 图标 → 文字。
 * 文字超宽时按 `available = size - gap * 2` 等比缩小字号，算式在 core 里只写一遍。
 */
export const avatar = defineContract({
  name: 'avatar',
  level: 'L1',

  parts: {
    root: 'animal-avatar',
    img: 'animal-avatar__img',
    string: 'animal-avatar__string',
  },

  state: {
    placeholder: ['data-placeholder'],
  },

  props: {
    shape: "'circle' | 'square' = 'circle'",
    size: "'small' | 'middle' | 'large' | number = 'middle'",
    src: 'string',
    alt: 'string',
    icon: 'node',
    gap: 'number = 4',
    onError: 'callback?',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    shape: '形状',
    size: '预设尺寸或任意像素值',
    src: '图片地址；为空或加载失败时回退到图标 / 文字',
    alt: '图片替代文本',
    icon: '图标占位；未传时用默认用户图标',
    gap: '文字与边界的间距，超宽时按此缩放',
    onError: '图片加载失败回调；返回 false 可阻止回退',
    children: '文字头像内容',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: ['Avatar 不可聚焦；图片加载失败不改变焦点顺序'],

  structure: {
    root: ['img', 'string'],
    order:
      'root 内只有一个子节点：有图是 img，无图是 string（内含图标或文字）。' +
      '图片加载失败且 onError 未返回 false 时回退到 string',
  },

  decision: [
    {
      topic: '占位态的表达',
      verdict: '`data-placeholder`（存在即真），不再输出 `--placeholder` 类名（**breaking**）',
      reason: '§5.3 / §5.7：布尔状态走 data-*。',
      breaking: true,
    },
    {
      topic: 'shape 的表达',
      verdict: '保留修饰符 `--shape-square`',
      reason:
        'shape 是 prop 派生的形态而非运行中翻转的状态，与 Button 的 `--primary` 同类；' +
        'Vue 存量已经是这个写法，保留即可。圆形是默认值，不输出修饰符。',
      breaking: false,
    },
    {
      topic: '尺寸与字号的表达',
      verdict: 'width / height / lineHeight / fontSize 写内联 style',
      reason:
        'size 可以是任意像素数，预设只是三个取值；字号随尺寸换算（自定义尺寸按 0.4 倍）。' +
        '这属于 §5.7 允许的动态几何，写成类名会退化成 3 个固定档位。',
      breaking: false,
    },
    {
      topic: '文字缩放的算式',
      verdict: '`avatarTextScale(textWidth, size, gap)` 放 core，四框架共用',
      reason:
        '两版都是 `textWidth > size - gap*2 ? available / textWidth : 1`。' +
        '这类边界条件（available <= 0、宽度未测到）必须四份实现一致，放 core 只写一遍。',
      breaking: false,
    },
    {
      topic: '纯图标头像的无障碍名',
      verdict: '无图且无文字时 root 加 `role="img"` 与 `aria-label="avatar"`',
      reason:
        '两版都这么做：纯装饰图标如果被读屏读成一串 path 是无意义的。' +
        '有文字时文字本身就是可访问名，不再加 role。\n' +
        '注意：`avatar` 这个英文名目前硬编码，与 messages 的分工是「可翻译 UI 文案进 messages，' +
        '结构性默认名暂留」；后续若需要本地化，追加 `avatar.label` 键即可（追加不 breaking）。',
      breaking: false,
    },
  ],
});
