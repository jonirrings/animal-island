import { defineContract } from '../src/define.mjs';

/**
 * Image —— L1，图片相框与预览。
 *
 * 存量：React `animal-island-ui/src/components/Image`（约 230 行）、
 * Vue `animal-island-vue/src/components/Image`（约 230 行）。两版一致：
 * 加载态、失败占位、点击预览（浮层 + 焦点管理 + 滚动锁）、三种相框、十四个底色。
 *
 * 预览是浮层，但版本里归在 L1（无焦点陷阱队列、无叠层管理）；本仓沿用，
 * 焦点圈定与滚动锁复用 core 与内部的 bodyScrollLock 单例。
 */
export const image = defineContract({
  name: 'image',
  level: 'L1',

  parts: {
    root: 'animal-image',
    img: 'animal-image__img',
    errorIcon: 'animal-image__error-icon',
    errorText: 'animal-image__error-text',
    stampYear: 'animal-image__stamp-year',
    mask: 'animal-image__mask',
    dialog: 'animal-image__dialog',
    previewImg: 'animal-image__preview-img',
    close: 'animal-image__close',
    closeMark: 'animal-image__close-mark',
  },

  state: {
    loaded: ['data-loaded'],
    error: ['data-error'],
    previewable: ['data-previewable'],
    open: ['data-open'],
  },

  props: {
    src: 'string',
    alt: "string = ''",
    width: 'number | string?',
    height: 'number | string?',
    color: "ImageColor = 'white'",
    variant: "'default' | 'bordered' | 'stamp' = 'default'",
    stampYear: 'string?',
    lazy: 'boolean = false',
    preview: 'boolean = true',
    onLoad: 'callback?',
    onError: 'callback?',
    messages: 'DeepPartial<Messages.image>?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    src: '图片地址',
    alt: '替代文本；留空表示装饰性图片',
    width: '相框宽度',
    height: '相框高度',
    color: '底色；仅 bordered 相框与错误占位生效',
    variant: '相框类型：default / bordered / stamp',
    stampYear: 'stamp 相框右上角的发行年份',
    lazy: '原生懒加载',
    preview: '点击弹出大图预览',
    onLoad: '图片加载完成',
    onError: '图片加载失败',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式，作用在相框',
  },

  messages: {
    errorText: '图片加载失败',
    previewAria: '图片预览',
    previewAriaAlt: '查看图片：{alt}',
    closeAria: '关闭预览',
  },

  keyboard: [
    'preview 开启时相框是原生 button：Enter 与 Space 打开预览',
    '预览打开后焦点落在关闭按钮，Escape 关闭，Tab 保持在关闭按钮上',
    '关闭后焦点回到打开预览的元素',
  ],

  structure: {
    root: ['img', 'errorIcon', 'errorText', 'stampYear'],
    order:
      'root（preview 时是 button，否则 span）> img（加载完成后 data-loaded）；' +
      '失败时 root 换成 span[role=img] 并渲染 errorIcon + errorText；' +
      '预览打开时 portal 到 body：mask > dialog（close + previewImg）',
    wrapper:
      'stamp 相框在右上角渲染 stampYear；预览遮罩点按关闭，对话框点按不冒泡',
  },

  decision: [
    {
      topic: '预览的层级归属',
      verdict: '保留在 Image 内，复用 core 的滚动锁与内部 bodyScrollLock 单例',
      reason:
        '预览是 Image 的默认行为（`preview` 默认 true），拆成独立组件会改变上游 API。' +
        '需要与 Modal 共用同一把 body 滚动锁，因此用框架包内部的单例而不是新建一份。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict: '`data-loaded` / `data-error` / `data-previewable` / `data-open`（**breaking**）',
      reason: '§5.3 / §5.7：布尔状态走 data-*。Vue 存量用 `--loaded` / `--error` 修饰符类名。',
      breaking: true,
    },
    {
      topic: '错误占位文案',
      verdict: '`messages.errorText`，默认「图片加载失败」',
      reason: '两版都把文案硬编码在实现里；放进 messages 后才能被 LocaleProvider 覆盖。',
      breaking: false,
    },
    {
      topic: '图标来源',
      verdict: '内联 SVG，不依赖图标包的 ImageIcon',
      reason:
        '错误占位是 32px 的单色图标，内联一行 path 即可；' +
        '引入图标包会给组件库增加一个 peer 依赖，而此处没有可定制需求。',
      breaking: false,
    },
  ],
});
