import { defineContract } from '../src/define.mjs';

/**
 * Drawer —— L2，下沉景深抽屉。
 *
 * 存量：React `animal-island-ui/src/components/Drawer`、Vue
 * `animal-island-vue/src/components/Drawer`。
 *
 * 与 Modal 的差别只有两处：面板贴着视口边缘滑入，以及打开时把页面主体缩小
 * 制造景深。portal、焦点陷阱、Esc、滚动锁全部复用 Modal 已验证的那一套；
 * 景深逻辑收进 `@animal-island/core` 的 `pushBackground`，四框架只负责调用与恢复。
 *
 * 面板**始终留在 DOM 里**（存量如此）：关闭态由 placement 的 translate 偏移定义，
 * 打开时覆盖为 `transform: none`，CSS transition 因此能自动反向播放退场动画。
 */
export const drawer = defineContract({
  name: 'drawer',
  level: 'L2',

  parts: {
    mask: 'animal-drawer__mask',
    root: 'animal-drawer',
    header: 'animal-drawer__header',
    title: 'animal-drawer__title',
    close: 'animal-drawer__close',
    body: 'animal-drawer__body',
    footer: 'animal-drawer__footer',
  },

  state: {
    open: ['data-state=open'],
    closed: ['data-state=closed'],
  },

  props: {
    open: 'boolean',
    title: 'node',
    placement: "'left' | 'right' | 'top' | 'bottom' = 'right'",
    width: 'number | string = 378',
    height: 'number | string = 300',
    maskClosable: 'boolean = true',
    pushBackground: 'boolean = true',
    footer: 'node | null',
    onClose: 'callback?',
    maskStyle: 'style?',
    messages: 'DeepPartial<Messages.drawer>?',
    className: 'string?',
    style: 'style?',
    children: 'node',
  },
  propDocs: {
    open: '是否可见',
    title: '标题；提供时作为 aria-labelledby 的目标，并显示右上角关闭按钮',
    placement: '滑入方向',
    width: '面板宽度，仅 left / right 生效；数字按 px 处理',
    height: '面板高度，仅 top / bottom 生效；数字按 px 处理',
    maskClosable: '点击遮罩关闭',
    pushBackground: '打开时把页面主体缩小并加圆角，制造景深',
    footer: '底部区域；传 null 或不传都不渲染（与 Modal 的三态不同，见 decision）',
    onClose: '请求关闭时触发（遮罩 / Esc / 关闭按钮）',
    maskStyle: '遮罩层的内联样式',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在面板类名之后',
    style: '面板的内联样式',
    children: '抽屉内容',
  },

  messages: {
    closeAria: '关闭',
  },

  keyboard: [
    'Escape closes the drawer',
    'Tab cycles focus within the panel and wraps at both ends',
    'Shift+Tab cycles backwards within the panel',
    'focus returns to the previously focused element on close',
    'closed panel is inert: it cannot be reached with Tab',
  ],

  structure: {
    root: ['header', 'body', 'footer'],
    mask: ['root'],
    order:
      'portal 根（data-animal-drawer-portal）> mask > root(panel) > header(title + close), body, footer',
    wrapper:
      'mask 是 fixed 全屏遮罩，root 是 fixed 面板；关闭态 root 带 data-state=closed、aria-hidden 与 inert',
  },

  decision: [
    {
      topic: '关闭时是否卸载',
      verdict: '始终渲染，关闭态用 data-state=closed + aria-hidden + inert 排除；不卸载（**breaking**）',
      reason:
        '存量依赖「元素一直在 DOM 里」实现退场动画：关闭态由 placement 的 translate 定义，' +
        '打开时覆盖为 none，transition 反向播放。若像 Modal 那样在 !open 时返回 null，' +
        '抽屉会瞬间消失、没有滑出。代价是关闭状态也占一个隐藏 dialog，' +
        '用 inert（关掉 Tab 与指针）与 aria-hidden 保证它不可达。',
      breaking: true,
    },
    {
      topic: '打开状态的表达',
      verdict: 'mask 与 panel 都用 data-state=open / closed，不再拼 className（**breaking**）',
      reason:
        '§5.3：随交互翻转的布尔状态走 data-*。存量 React 用 styles.maskOpen / styles.panelOpen，' +
        'Vue 用 animal-drawer__panel--open，命名已经分叉。',
      breaking: true,
    },
    {
      topic: 'placement 的 DOM 表达',
      verdict: '面板上的修饰符 `animal-drawer--left|right|top|bottom`',
      reason:
        'placement 是 props 直接派生的静态变体（§5.2），与 Tooltip 的 placement、Modal 的 variant 一致；' +
        '不拆成 data-placement，因为样式需要它参与 transform 的初始值。',
      breaking: false,
    },
    {
      topic: '换方向时的过渡',
      verdict: 'placement 变化的那一帧禁用过渡，并把面板直接放到新方向的场外，下一帧恢复',
      reason:
        '关闭位置由 placement 的 translate 决定（left 是 -100%，right 是 +100%）。既然面板常驻 ' +
        'DOM，换方向时这两个值之间会被 transform 的 transition 动画化；新定位（right: 0）叠加 ' +
        '旧的 -100%，面板就出现在屏幕中间再滑走 —— 看起来是「从左飞到右」。跳变本该瞬时（此时 ' +
        '面板在屏幕外），所以那一帧写 transition: none 并直接落到新方向的场外，下一帧撤掉后 ' +
        '过渡恢复，面板从正确的一侧滑入。四框架的落点方式不同：React/Svelte/Vue 走状态，' +
        'Solid 必须命令式写 style（createRenderEffect 内的 signal 写入会被批处理推迟，赶不上该帧）。',
      breaking: false,
    },
    {
      topic: '背景下沉的归属',
      verdict: '收进 `@animal-island/core` 的 `pushBackground`，返回恢复函数',
      reason:
        '遍历 body 子元素、跳过 fixed 与 portal、记录/恢复内联样式、rAF 错开 transition —— ' +
        '四份手写会在「谁被跳过」和「恢复顺序」上分叉，表现为首开卡顿或关掉后背景仍缩着。' +
        'portal 根打 `data-animal-drawer-portal`，由调用方传给 isIgnored 跳过。',
      breaking: false,
    },
    {
      topic: 'footer 的三态',
      verdict: '不做三态：不传或 null 都不渲染',
      reason:
        'Modal 的 footer 三态是因为它有默认的取消/确定按钮；Drawer 存量两版都没有默认 footer，' +
        '套用三态只会让「不传」变成渲染一个空容器。§4.4 规则 2：能被现有语义表达的，不新增开关。',
      breaking: false,
    },
    {
      topic: '关闭按钮的可访问名',
      verdict: '移入 messages 的 `closeAria`，默认「关闭」',
      reason:
        '两版都硬编码 aria-label="关闭"，四框架各写一份。§6.6：组件内不出现硬编码 UI 文案。',
      breaking: false,
    },
    {
      topic: 'Cursor 包裹',
      verdict: '保留 Cursor 包住 mask，与 Modal 一致',
      reason:
        '存量两版都用 Cursor 让抽屉区域继承手绘光标。它不是可选装饰（不加时光标会退回系统箭头，' +
        '与页面其余部分不一致），因此随组件一起移植。',
      breaking: false,
    },
  ],
});
