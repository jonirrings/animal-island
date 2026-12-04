import { defineContract } from '../src/define.mjs';

/**
 * Notification —— L2，命令式通知队列。
 *
 * 存量：React `animal-island-ui/src/components/Notification`（734 行，含 portal 与 store）、
 * Vue `animal-island-vue/src/components/Notification`（990 行）。
 *
 * 它与其余 L2 的区别是**没有 props**：对外接口是 `Notification.success({...})` 这类
 * 命令式调用，通知节点由组件自己在 body 上造根节点渲染。因此契约里的 `props`
 * 描述的是 `NotificationConfig` 的字段，而不是组件 props。
 *
 * 队列、自动关闭计时与退场延迟放进 `@animal-island/core` 的 `notification.ts`：
 * 四框架各写一遍这些时序，必然在「到期 → 播动画 → 移除 → 回调」的顺序上分叉。
 * 四个包各自模块级建一个 store，所以通知是「包级单例」，与上游的模块级 store 一致。
 */
export const notification = defineContract({
  name: 'notification',
  level: 'L2',

  parts: {
    root: 'animal-notification',
    container: 'animal-notification__container',
    icon: 'animal-notification__icon',
    body: 'animal-notification__body',
    title: 'animal-notification__title',
    description: 'animal-notification__description',
    actions: 'animal-notification__actions',
    close: 'animal-notification__close',
  },

  state: {
    leaving: ['data-leaving'],
    clickable: ['data-clickable'],
  },

  props: {
    message: 'node',
    description: 'node?',
    duration: 'number = 4.5',
    position: "'top' | 'topLeft' | 'topRight' | 'bottom' | 'bottomLeft' | 'bottomRight' = 'top'",
    type: "'success' | 'info' | 'warning' | 'error' = 'info'",
    icon: 'node?',
    btn: 'node?',
    key: 'string?',
    onClose: 'callback?',
    onClick: 'callback?',
    closeIcon: 'node?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    message: '标题，必填；`Notification.success("纯文本")` 等价于只传 message',
    description: '正文，可省略',
    duration: '自动关闭时长（秒）；0 表示不自动关闭',
    position: '出现位置，六个方向决定容器贴在视口的哪一角',
    type: '类型，决定配色与默认图标',
    icon: '自定义图标，优先于 type 的默认图标',
    btn: '操作按钮，渲染在关闭按钮左侧',
    key: '唯一 key；同 key 再次 open 会更新现有通知而不是新增',
    onClose: '关闭回调；点关闭按钮、自动到期与 destroy 都会触发',
    onClick: '点击通知本体的回调；提供时本体可聚焦，Enter / Space 等效于点击',
    closeIcon: '自定义关闭图标',
    className: '使用方类名，追加在通知卡片类名之后',
    style: '使用方内联样式，作用在通知卡片',
  },

  messages: {
    closeAria: '关闭',
  },

  keyboard: [
    'the close button is a native button and is reachable with Tab',
    'when onClick is provided the card is focusable and Enter / Space trigger it',
    'Escape does not close a notification; the close button or duration does',
  ],

  structure: {
    root: ['icon', 'body', 'actions', 'close'],
    order:
      'host（body 上的空 div）> container（每个 position 一个）> root（单条）> icon + body（title, description）+ actions? + close',
    wrapper:
      'root 是单条通知卡片；container 按 position 分组，六个容器各自 fixed 在视口一角，host 本身 pointer-events: none',
  },

  decision: [
    {
      topic: '队列与计时的归属',
      verdict: 'store、自动关闭计时与退场延迟全部进 `@animal-island/core` 的 `notification.ts`',
      reason:
        '「到期 → 播 250ms 退场 → 移除 → onClose」这条时序若交给四份实现，React 的 effect、' +
        'Vue 的 watch、Solid 的 createEffect、Svelte 的 $effect 各有各的清理陷阱，' +
        '最终表现为某个框架少播一次动画或多留一条通知。四框架只订阅 store 并渲染。',
      breaking: false,
    },
    {
      topic: '挂载方式',
      verdict: '四个包各建一个模块级 store，首次 open 时把宿主挂到 body（幂等）',
      reason:
        '命令式 API 必须在组件树之外渲染，四个框架各需要一个 mount 助手' +
        '（createRoot / createApp / render / mount）。store 在模块级创建，因此同一包内的调用共享一个队列；' +
        '不同框架包之间互不干扰。这个「包级单例」与上游的模块级 store 行为一致。',
      breaking: false,
    },
    {
      topic: 'config.type 与方法默认值的优先级',
      verdict: '`config.type` 优先于 `Notification.success` 这类方法的默认值',
      reason:
        '上游 `open(config, type)` 把 `type` 参数写在 `...normalized` 之后，' +
        '因此 `Notification.open({ type: "error" })` 实际渲染成 info，config 里的 type 永远无效。' +
        '这是实现缺陷而不是设计，按直觉修正（**行为变更，无调用方受影响**）。',
      breaking: false,
    },
    {
      topic: '退场的实现',
      verdict: 'core 标 `leaving` 并延迟 250ms 移除；四框架只按状态渲染，不各自计时',
      reason:
        '与 Modal / Select 的「关闭即卸载」不同：通知是浮层，突然消失没有交代。' +
        '上游保留 250ms 淡出，本仓沿用，但计时放在 store 里，四框架不会各写一遍。',
      breaking: false,
    },
    {
      topic: 'destroy 与 onClose',
      verdict: '`destroy()` 无论带不带 key，都同步触发每条的 onClose',
      reason:
        '上游已有这条注释：调用方常在 onClose 里设置 dismissed / abort 之类的闭包标志位，' +
        '若 destroy 路径跳过 onClose，同 key 再 open 时旧状态会「复活」。' +
        '顺序也是上游的：先移除再回调，因此 onClose 里查到的 DOM 已更新。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict: '`data-leaving` / `data-clickable`；type 与 position 用修饰符（**breaking**）',
      reason:
        '§5.3：随交互翻转的布尔状态走 data-*。存量的 `.leaving`、`.clickable` 是第二套类名。' +
        'type 与 position 是 props 直接派生的静态变体（§5.2），保留修饰符：' +
        '`--success` 等与容器的 `--top-left` 等。',
      breaking: true,
    },
    {
      topic: '关闭按钮的可访问名',
      verdict: '硬编码的 aria-label="close" 改为 messages 的 `closeAria`（**breaking**）',
      reason: '§6.6：组件内不出现硬编码 UI 文案；上游写的是英文 close，中文界面下读屏会念英文。',
      breaking: true,
    },
    {
      topic: '角色与实时播报',
      verdict: '可点击时 role=button；否则 error 用 alert + assertive，其余 status + polite',
      reason:
        '命令式插入的节点不会带来焦点变化，必须由 live region 主动播报。' +
        'error 属于需要立刻知道的失败，用 assertive；其余用 polite 以免打断当前朗读。',
      breaking: false,
    },
    {
      topic: '导出形态',
      verdict: '`Notification` 是命令式 API 对象（与上游同名同形），另外导出 `NotificationHost` 组件',
      reason:
        '保持 `Notification.success(...)` 不变，存量调用零改动。' +
        '`NotificationHost` 给需要自己控制挂载点的场景（例如已有 portal 容器），' +
        '默认挂载逻辑不依赖它。',
      breaking: false,
    },
  ],
});
