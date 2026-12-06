import { defineContract } from '../src/define.mjs';

/**
 * Calendar —— L1，月历面板。
 *
 * 存量：React `animal-island-ui/src/components/Calendar`（708 行）、
 * Vue `animal-island-vue/src/components/Calendar`（1180 行）。两版一致：
 * 月网格、选中日期、跨天事项条、悬停与拖拽创建。
 *
 * 日期数学与 DatePicker 共用 `@animal-island/core` 的 `calendar.ts`：
 * 月网格必须逐格一致，否则同一日期在两个组件里会落在不同列。
 * 事项条的跨周切段与行分配（`layoutCalendarEvents`）也放在那里 ——
 * 四份手写必然在「跨周续接段算不算新行」上分叉。
 */
export const calendar = defineContract({
  name: 'calendar',
  level: 'L1',

  parts: {
    root: 'animal-calendar',
    header: 'animal-calendar__header',
    title: 'animal-calendar__title',
    nav: 'animal-calendar__nav',
    prev: 'animal-calendar__prev',
    prevYear: 'animal-calendar__prev-year',
    next: 'animal-calendar__next',
    nextYear: 'animal-calendar__next-year',
    today: 'animal-calendar__today',
    weekRow: 'animal-calendar__week-row',
    weekCell: 'animal-calendar__week-cell',
    grid: 'animal-calendar__grid',
    week: 'animal-calendar__week',
    cell: 'animal-calendar__cell',
    dayNumber: 'animal-calendar__day-number',
    events: 'animal-calendar__events',
    event: 'animal-calendar__event',
    eventTime: 'animal-calendar__event-time',
    eventTitle: 'animal-calendar__event-title',
    overflow: 'animal-calendar__overflow',
  },

  state: {
    selected: ['data-selected'],
    today: ['data-today'],
    outside: ['data-outside'],
    active: ['data-active'],
    dragging: ['data-dragging'],
    inRange: ['data-in-range'],
    continuesFrom: ['data-continues-from'],
    continuesTo: ['data-continues-to'],
    preview: ['data-preview'],
  },

  props: {
    value: 'string?',
    defaultValue: 'string?',
    panelValue: 'string?',
    defaultPanelValue: 'string?',
    onChange: 'callback?',
    onPanelChange: 'callback?',
    events: 'CalendarEvent[] = []',
    showEventTime: 'boolean = true',
    draggableEvents: 'boolean = false',
    onEventCreate: 'callback?',
    locale: "TimeLocale = 'zh-cn'",
    messages: 'DeepPartial<Messages.calendar>?',
    ariaLabel: 'string?',
    ariaLabelledby: 'string?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '选中的日期 `YYYY-MM-DD`（受控）；缺省时组件自己维护',
    defaultValue: '非受控的初始选中日期；不传时默认选中今天',
    panelValue: '面板展示的月份 `YYYY-MM` 或 `YYYY-MM-DD`（受控）；传入后必须配合 onPanelChange 回写，否则无法翻月',
    defaultPanelValue: '非受控的初始展示月份；缺省时跟随选中值 / 今天',
    onChange: '点选单元格或「今天」时触发，参数为 `YYYY-MM-DD`；点选上下月补位格时面板会跟到该月',
    onPanelChange: '面板月份变化时触发，参数为 `YYYY-MM`',
    events: '事项列表；跨天事项传 start 与 end',
    showEventTime: '事项条上展示起始时间（HH:mm），跨周续接段不重复展示',
    draggableEvents: '允许按住日期格拖到另一格创建事项',
    onEventCreate: '拖拽结束时触发，参数为归一化后的 `[开始, 结束]`',
    locale: '星期表头与标题里的月份用哪种语言',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    ariaLabel: '无可见标题时的无障碍名',
    ariaLabelledby: '关联外部可见 label 的 id',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
  },

  messages: {
    ariaLabel: '日历',
    prevMonth: '上个月',
    nextMonth: '下个月',
    prevYear: '上一年',
    nextYear: '下一年',
    today: '今天',
    overflow: '还有 {count} 条',
  },

  keyboard: [
    'root 不整体可聚焦；每个日期格是原生 button，按 roving tabindex 只有一个进入 Tab 序列',
    'ArrowLeft / ArrowRight move a day, ArrowUp / ArrowDown move a week',
    'PageUp / PageDown move a month',
    'Home / End jump to the first / last day of the week',
    'Enter or Space selects the focused date',
    'the 今天 button selects today and moves the panel back to its month',
    'clicking a trailing/leading cell of an adjacent month selects it and moves the panel to that month',
    'keyboard movement moves DOM focus with the cursor: after paging the month the new active cell takes focus, so the next keypress still pages instead of scrolling the page',
  ],

  structure: {
    root: ['header', 'weekRow', 'grid'],
    order:
      'root（div，role=group）> header（nav（prevYear + prev）+ title + nav（today + next + nextYear））+ ' +
      'weekRow（weekCell × 7）+ grid（div，role=grid；week（div，role=row）× 6 > cell × 7 + events（event × n + overflow?））',
    a11y:
      'role 的三层是必需的：grid 里只能放 row，row 里只能放 gridcell。' +
      '此前把 role=grid 挂在 root 上（root 里还有 header / nav），' +
      'axe 报 aria-required-children / aria-required-parent（critical）。' +
      'cell 是 button，无障碍名用「2026年6月1日」这类含可见数字的自然语言日期，' +
      '不能用 YYYY-MM-DD —— 可见文本是「1」，而 2026-06-01 里没有独立的「1」，' +
      '语音控制用户说「点击 1」会匹配不到（axe: label-content-name-mismatch）。',
    wrapper:
      '每个 week 是一行，内部 7 个 cell 均分宽度、绝对定位的事项层覆盖整行；' +
      '事项条以 left / width 的百分比定位，跨列由 span 决定。' +
      'cell 是 button，带 data-today / data-outside / data-selected / data-active；' +
      '拖拽经过的格子带 data-in-range，root 在拖拽期间带 data-dragging，' +
      '并且按当前区间渲染一条带 data-preview 的预览事项 —— 它只是视觉反馈，' +
      '不进 events、不参与布局缓存。',
  },

  decision: [
    {
      topic: '日期数学的归属',
      verdict: '与 DatePicker 共用 core 的 `calendar.ts`，不引入 dayjs',
      reason:
        '两个组件的月网格必须逐格一致。共享后「周日起始、固定 6 行、1 日所在周的周日」' +
        '只定义一次；加减用 UTC 天序号，绕开夏令时。',
      breaking: false,
    },
    {
      topic: '事项布局算法',
      verdict: '跨周切段与行分配放 core 的 `layoutCalendarEvents`',
      reason:
        '「跨天事项按周切成不超过 7 列的片段」「每段贪心找第一个空闲行」是纯函数，' +
        '但分支多。四份手写会在「续接段算不算新行」「溢出怎么数」上分叉，' +
        '表现为某个框架的事项条压到日期数字上。',
      breaking: false,
    },
    {
      topic: '宽度驱动的缩放',
      verdict: '不做母版那种按面板宽度线性缩放行高与字号；行高走 CSS 常量',
      reason:
        '母版用 ResizeObserver 量宽度、按 750px 基准算系数，再内联到行高与事项位置。' +
        '四框架各写一遍测量与内联样式，SSR 首帧还有一次跳变。这里让行高与字号固定、' +
        '面板宽度铺满父容器，窄容器里事项文字截断（ellipsis）。视觉上与母版接近，' +
        '但不再随宽度等比放大。',
      breaking: true,
    },
    {
      topic: '事项时间的展示',
      verdict: '`showEventTime` 默认 true；跨周续接段不重复展示时间',
      reason:
        '与母版一致：时间只在事项的第一段出现，续接段只留标题。否则跨周事项每周都会' +
        '重复一遍起始时间，看起来像多个事项。',
      breaking: false,
    },
    {
      topic: '头部布局',
      verdict: '三段式：左侧上一年 / 上个月，中间年月，右侧今天 / 下个月 / 下一年',
      reason:
        '与母版一致。年月居中让「当前在看哪个月」成为视觉重心，两侧按粒度分组 ' +
        '（年在外、月在内）比把四个按钮排在一起更容易扫读。今天按钮回到当月并选中今天。',
      breaking: false,
    },
    {
      topic: '点选补位格是否翻月',
      verdict: '选中该日期的同时把面板切到它所在的月份；拖拽创建不翻月',
      reason:
        '母版的 selectDate 在日期月份与当前视图不一致时同步换月。补位格本来就是「上/下个月的入口」，' +
        '选中后不翻月会让选中的日子立刻离开视野，看上去像点击没生效。拖拽走的是另一条路径：' +
        '母版 finishDrag 只调 onEventCreate，因此跨月拖拽创建事项时面板留在原月 —— 这一条照搬。',
      breaking: false,
    },
    {
      topic: '溢出提示的位置与样式',
      verdict: 'span 在事项区上方：横跨格子、accent 淡底、8px 圆角、文字居中的一条带',
      reason:
        '母版把「还有 N 条」放在日期数字正下方，是块级元素、撑满格子宽度、带 ' +
        'accent-soft 底色与圆角。照搬这套视觉，比放在事项区末尾更易读：那里既是格子底部、' +
        '又只有文字宽，看起来像零散的角标。代价是事项区起点要从 44px 下移到 52px 给它让位 ' +
        '（母版按格动态下移，这里统一让位，换取四框架一致与实现简单）。',
      breaking: false,
    },
    {
      topic: '选中格的视觉',
      verdict: '整格铺 accent 的浅色底（#e6f9f6）加 12px 圆角，日期圆同时变实心 accent',
      reason:
        '母版 cell 自带 12px 圆角、选中时铺底色。只给日期圆上色看不出「选中了整整一格」，' +
        '而不带圆角的底色在 7 列网格里是个直角方块，与原版差别明显。悬停同样铺底色' +
        '（#f4f0e4），所以圆角与过渡一起加在 cell 上，选中态排在最后并压住 :hover。',
      breaking: false,
    },
    {
      topic: '事项条的配色',
      verdict: '五组变体与母版逐值一致：背景、1px 半透明同色系边框、同色系深色文字',
      reason:
        '母版每种颜色是一套三元组（底 / 边 / 字），只抄背景会让文字与原版对不上；' +
        '浅底色离开描边还会糊在白色格子里。未传 color 的事项不写变体类、走 accent 的' +
        '淡青绿基础样式 —— 与母版一致，也让「没指定颜色」和「指定 teal」保持可区分。' +
        '注意母版 teal 变体实际是橙系（键名与色相错配），照搬以免出现两套色板。',
      breaking: false,
    },
    {
      topic: '头部图标来源',
      verdict: '月历与四个翻页标记全部用图标包的 CalendarIcon / ChevronLeft·RightIcon',
      reason:
        '母版头部四个图标都来自 naive-icons（月历 16、年翻页 14，strokeWidth 2.4～2.6），' +
        '不是内联 SVG。这里对齐同一做法：四个包都已声明 `*-icons` 为 peer，Upload 的' +
        '完成 / 预览 / 删除也用它，组件内部再混入内联画法只会多一套需要单独维护的路径。' +
        '图标包是 48×48 彩色画板，按 size 缩到 14/16，与 Upload 里同样缩放一致。',
      breaking: false,
    },
    {
      topic: '拖拽的视觉反馈',
      verdict: '拖拽期间渲染一条 data-preview 的预览事项，与真实事项同层同尺寸',
      reason:
        '只有格子底色的高亮不足以让人看出「正在创建什么」—— 起止日期、跨了几列都不可见，' +
        '会被当成拖拽没生效。预览条由当前区间合成，走同一套 layoutCalendarEvents，' +
        '所以拖动时它的位置与松手后的结果完全一致。',
      breaking: false,
    },
    {
      topic: '拖拽创建',
      verdict: '指针按下与松手所在格的闭区间；方向不限，起点晚于终点时交换',
      reason:
        '归一化放 core（`resolveDragRange`），四框架只负责记录起点与当前指针所在格。' +
        '交互期间经过的格子标 `data-in-range`，不做事项条预览。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict:
        'data-selected / data-today / data-outside / data-active / data-dragging / data-in-range / data-continues-*（**breaking**）',
      reason:
        '§5.3：布尔状态一律 data-*。存量的 `cellSelected`、`eventContinues` 是第二套类名。' +
        '颜色是事项的静态变体，走修饰符 `--teal` 等（§5.2）。',
      breaking: true,
    },
    {
      topic: 'aria 属性命名',
      verdict: "存量 `'aria-label'` / `'aria-labelledby'` 改为 ariaLabel / ariaLabelledby（**breaking**）",
      reason: '与 Tabs / Avatar / Select / TimePicker / DatePicker 同一处理。',
      breaking: true,
    },
    {
      topic: '受控面板月份',
      verdict: '保留 panelValue + onPanelChange，Vue 额外提供 `v-model:panelValue`',
      reason:
        '母版两版都有受控面板。翻月必须能被外部感知（加载当月数据是常见诉求），' +
        '因此回调在翻月时触发。',
      breaking: false,
    },
    {
      topic: 'Vue 的 v-model',
      verdict: 'Vue 额外提供 `update:value` 与 `update:panelValue`',
      reason: 'v-model 是语法糖，不改变契约语义。',
      breaking: false,
    },
    {
      topic: '事项标题的类型',
      verdict: '四框架统一为 node（Svelte 用 Snippet，Vue 用 slot / 字符串）',
      reason:
        '§4.4 规则 1（行为取并集）：React 接受 ReactNode，Vue 只接受字符串。' +
        '统一为 node 后四个框架都能放富内容；纯文本仍是最简单的用法。',
      breaking: false,
    },
  ],
});
