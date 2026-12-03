import { defineContract } from '../src/define.mjs';

/**
 * Modal —— L2 试点，验证 portal、焦点陷阱、Esc/遮罩关闭、滚动锁、SSR、环境注入
 * （PORTING-PLAN §9 P0）。
 *
 * 存量：React `animal-island-ui/src/components/Modal`、
 * Vue `animal-island-vue/src/components/Modal`。两版 DOM 结构一致：
 * mask > dialog(root) > body > (header > title, content, footer)。
 *
 * 实现依赖 Cursor（自定义光标外壳）与 Typewriter（打字机），二者在 P0 内一并做最小实现，
 * 见 decision 最后一条。
 */
export const modal = defineContract({
  name: 'modal',
  level: 'L2',

  parts: {
    mask: 'animal-modal__mask',
    root: 'animal-modal',
    body: 'animal-modal__body',
    header: 'animal-modal__header',
    title: 'animal-modal__title',
    content: 'animal-modal__content',
    footer: 'animal-modal__footer',
  },

  state: {
    open: ['data-state=open'],
    disabled: ['data-disabled'],
  },

  props: {
    open: 'boolean',
    variant: "'default' | 'game' = 'game'",
    title: 'node',
    width: 'number | string = 520',
    maskClosable: 'boolean = true',
    footer: 'node | null',
    onClose: 'callback?',
    onOk: 'callback?',
    typeSpeed: 'number = 80',
    typewriter: 'boolean = true',
    maskStyle: 'style?',
    messages: 'DeepPartial<Messages.modal>?',
    className: 'string?',
    style: 'style?',
    onClick: 'callback?',
    children: 'node',
  },
  propDocs: {
    open: '是否可见',
    variant: '默认 game；游戏化外形用 clip-path 绘制',
    title: '标题；提供时作为 aria-labelledby 的目标',
    width: '弹窗宽度，数字按 px 处理',
    maskClosable: '点击遮罩关闭',
    footer: '底部区域三态：不传渲染默认按钮，null 不渲染，节点为自定义',
    onClose: '请求关闭时触发（遮罩 / Esc / 关闭按钮）',
    onOk: '点击确定时触发',
    typeSpeed: '打字机每字间隔 (ms)',
    typewriter: '内容是否用打字机效果逐字显示',
    maskStyle: '遮罩层的内联样式',
    messages: '覆盖内置文案（优先级高于 LocaleProvider）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
    onClick: '根节点点击回调，与内部处理合并（§6.7）',
    children: '弹窗内容',
  },


  messages: {
    cancel: '取消',
    confirm: '确定',
  },

  keyboard: [
    'Escape closes the modal',
    'Tab cycles focus within the dialog and wraps at both ends',
    'Shift+Tab cycles backwards within the dialog',
    'focus returns to the previously focused element on close',
  ],

  structure: {
    root: ['body'],
    body: ['header', 'title', 'content', 'footer'],
    order: 'mask wraps root; root > body > header > title, then content, then footer',
    wrapper: 'animal-modal__mask is the portal-level backdrop, rendered outside root',
  },

  decision: [
    {
      topic: '默认 footer 的开关',
      verdict: 'footer 三态：undefined = 渲染默认取消/确定，null = 不渲染，node = 自定义',
      reason:
        'PORTING-PLAN §4.4 规则 2 的示例就是这条。两版都已确认这层语义：React 用 footer === undefined/null ' +
        '判断，Vue 另加 showFooter 布尔。按最小充分集，showFooter 并入 footer 三态，Vue 侧迁移时删除该 prop。',
      breaking: true,
    },
    {
      topic: 'variant 默认值',
      verdict: '默认 game',
      reason:
        '两版实现都默认 game。React 的 JSDoc 注释写成「默认 default」是注释错误，不是行为差异；' +
        '本次一并订正注释（PORTING-PLAN §10 事实订正项）。',
      breaking: false,
    },
    {
      topic: '关闭/确认事件命名',
      verdict: 'onClose / onOk',
      reason:
        '§4.4 规则 3：命名以 React 为准。Vue 侧的 close / ok 事件映射为 onClose / onOk，' +
        'Vue 的 update:open 保留为 v-model 糖。',
      breaking: false,
    },
    {
      topic: 'variant 的 DOM 表达',
      verdict: '用 animal-modal--game 修饰符，不用 data-variant',
      reason:
        'variant 是视觉变体而非状态（§5.2 修饰符 --<variant>），开关它改变的是外框形状与 clip-path；' +
        'state 只承载 open（§5.3）。两版存量也都是修饰符形态（Vue --game、React 哈希）。',
      breaking: false,
    },
    {
      topic: 'P0 的隐藏依赖',
      verdict: 'Cursor 与 Typewriter 随 Modal 一并在 P0 做最小实现',
      reason:
        'React 与 Vue 的 Modal 实现都直接内嵌 Cursor 与 Typewriter，二者不是可选装饰。' +
        '若只做 Modal 会导致指针契约里引用了不存在的组件；因此 P0 实际范围是 5 个组件。',
      breaking: false,
    },
  ],
});
