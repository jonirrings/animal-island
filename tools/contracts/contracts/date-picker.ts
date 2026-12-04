import { defineContract } from '../src/define.mjs';

/**
 * DatePicker —— L2，日期 / 月份 / 范围选择。
 *
 * 存量：React `animal-island-ui/src/components/DatePicker`（901 行）、
 * Vue `animal-island-vue/src/components/DatePicker`（1322 行）。两版行为一致：
 * 日 / 月 / 年三级面板、范围双面板、悬停预览、待选值 + 确认。
 *
 * 值形态：日期模式 `YYYY-MM-DD`，月份模式 `YYYY-MM`，范围模式 `[开始, 结束]`，
 * 清空为 null。日期数学（严格解析、月网格、加减、范围归一）全部在
 * `@animal-island/core` 的 `calendar.ts`，与 Calendar 共用；解析与格式化都不引 dayjs。
 */
export const datePicker = defineContract({
  name: 'date-picker',
  level: 'L2',

  parts: {
    root: 'animal-date-picker',
    trigger: 'animal-date-picker__trigger',
    value: 'animal-date-picker__value',
    clear: 'animal-date-picker__clear',
    icon: 'animal-date-picker__icon',
    panel: 'animal-date-picker__panel',
    header: 'animal-date-picker__header',
    nav: 'animal-date-picker__nav',
    prev: 'animal-date-picker__prev',
    next: 'animal-date-picker__next',
    title: 'animal-date-picker__title',
    bodies: 'animal-date-picker__bodies',
    body: 'animal-date-picker__body',
    weekRow: 'animal-date-picker__week-row',
    weekCell: 'animal-date-picker__week-cell',
    grid: 'animal-date-picker__grid',
    cell: 'animal-date-picker__cell',
    panelCell: 'animal-date-picker__panel-cell',
    footer: 'animal-date-picker__footer',
    today: 'animal-date-picker__today',
    confirm: 'animal-date-picker__confirm',
  },

  state: {
    open: ['data-state=open'],
    closed: ['data-state=closed'],
    disabled: ['data-disabled'],
    placeholder: ['data-placeholder'],
    selected: ['data-selected'],
    rangeStart: ['data-range-start'],
    rangeEnd: ['data-range-end'],
    inRange: ['data-in-range'],
    outside: ['data-outside'],
    today: ['data-today'],
    cellDisabled: ['data-disabled'],
    active: ['data-active'],
  },

  props: {
    value: 'string | [string, string] | null?',
    defaultValue: 'string | [string, string]?',
    onChange: 'callback?',
    range: 'boolean = false',
    picker: "'date' | 'month' = 'date'",
    placeholder: 'string?',
    disabled: 'boolean = false',
    allowClear: 'boolean = false',
    size: "'small' | 'middle' | 'large' = 'middle'",
    status: "'error' | 'warning'?",
    format: 'string?',
    disabledDate: 'callback?',
    open: 'boolean?',
    onOpenChange: 'callback?',
    showToday: 'boolean = true',
    locale: "TimeLocale = 'zh-cn'",
    messages: 'DeepPartial<Messages.datePicker>?',
    ariaLabel: 'string?',
    ariaLabelledby: 'string?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '当前值：日期 `YYYY-MM-DD`，月份 `YYYY-MM`，范围 `[开始, 结束]`；清空为 null。缺省时组件自己维护',
    defaultValue: '非受控的初始值',
    onChange: '值变化时触发；清空收到 null，范围未凑齐两端时不触发',
    range: '范围模式：双月面板，点两次选起止',
    picker: '选择粒度：date 选日期，month 直接打开月份面板',
    placeholder: '未选中时的提示文案；缺省取 messages.placeholder',
    disabled: '禁用全部交互',
    allowClear: '有值时显示清除按钮',
    size: '触发区高度与字号',
    status: '校验状态，只影响触发区描边',
    format: '展示格式，支持日期 token；缺省按 picker 取 `YYYY-MM-DD` / `YYYY-MM`',
    disabledDate: '判断某日是否禁用；返回 true 的日期不可选也不可聚焦跳过',
    open: '展开状态（受控）；缺省时组件自己维护',
    onOpenChange: '展开状态变化时触发',
    showToday: '面板底部显示「今天」快捷按钮',
    locale: '表头的星期名与标题里的年月用哪种语言',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    ariaLabel: '无可见 label 时的无障碍名',
    ariaLabelledby: '关联外部可见 label 的 id',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
  },

  messages: {
    placeholder: '请选择日期',
    placeholderMonth: '请选择月份',
    placeholderRange: '开始日期 ~ 结束日期',
    clearAria: '清除日期',
    panelAria: '选择日期',
    prevMonth: '上个月',
    nextMonth: '下个月',
    prevYear: '上一年',
    nextYear: '下一年',
    today: '今天',
    confirm: '确定',
    separator: '~',
  },

  keyboard: [
    'closed: Enter / Space / ArrowDown / ArrowUp open the panel',
    'Escape closes the panel and returns focus to the trigger',
    'date view: ArrowLeft / ArrowRight move a day, ArrowUp / ArrowDown move a week',
    'PageUp / PageDown move a month; in month view a year; in year view ten years',
    'Enter or Space on a date picks it; in range mode the first press sets the start, the second the end',
    'Enter on the trigger confirms the pending value and closes the panel',
  ],

  structure: {
    root: ['trigger', 'panel'],
    trigger: ['value', 'clear', 'icon'],
    order:
      'root > trigger（role=combobox，aria-haspopup=dialog）> value / clear + icon；' +
      'open 时 root 内追加 panel（role=dialog）> header（prev + title×n + next）+ ' +
      'bodies（body × 1 或 2：weekRow + grid）> footer（today? + confirm）',
    wrapper:
      'root 是 position: relative 的容器；范围模式一次渲染两个 body（相邻两个月）。' +
      'panel 绝对定位，方向由 data-side / data-align 交给 CSS，不做 portal。' +
      '每个日期格是 button，date 视图下带 data-today / data-outside / data-selected /' +
      'data-range-start / data-range-end / data-in-range / data-active。',
  },

  decision: [
    {
      topic: '日期数学的实现',
      verdict: '在 core 的 `calendar.ts` 实现解析、序列化、月网格与加减，不引入 dayjs',
      reason:
        '两版母版都用 dayjs（含 customParseFormat 插件做严格解析）。为日期算术给四个包各加' +
        '一个运行时依赖不值得，且时空一致性要自己保证。core 用 UTC 天序号做加减，' +
        '绕开夏令时导致的 23/25 小时漂移；解析用 UTC 构造后核对字段，拒绝 2026-02-30。',
      breaking: false,
    },
    {
      topic: '与 Calendar 共享日期模块',
      verdict: '同一个 `calendar.ts` 同时服务 DatePicker 与 Calendar',
      reason:
        '两个组件的月网格必须逐格一致，否则同一日期在日历和选择器里落在不同列。' +
        '共享后「周日起始、固定 6 行」只定义一次。',
      breaking: false,
    },
    {
      topic: '提交时机',
      verdict: '点选只改待选值，点「确定」或按 Enter 才触发 onChange',
      reason:
        '与 TimePicker 一致。范围模式必须如此：第一次点击只定起点，若立刻提交会先冒出' +
        '一个半截范围。受控用法下也能避免外部收到一串中间值。',
      breaking: false,
    },
    {
      topic: '面板层级的切换',
      verdict: '日 / 月 / 年三级面板内置，点击标题在层级间切换；不额外暴露 mode prop',
      reason:
        '层级是导航手段而不是能力开关，母版也没有对应 prop。`picker="month"` 只决定' +
        '打开时落在哪一层（月份面板），不限制能否再往上层走。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict: 'data-state / data-disabled / data-placeholder / data-selected / data-range-* / data-outside / data-today / data-active（**breaking**）',
      reason:
        '§5.3：布尔与列表项状态一律 data-*。存量的 `dayCellSelected`、`dayCellInRange` 等' +
        '是第二套类名，且每个状态一个类，组合起来类名数量爆炸。' +
        '`size` / `status` / 范围模式是 props 直接派生的静态变体，仍用修饰符（§5.2）。',
      breaking: true,
    },
    {
      topic: 'aria 属性命名',
      verdict: "存量 `'aria-label'` / `'aria-labelledby'` 改为 ariaLabel / ariaLabelledby（**breaking**）",
      reason:
        '与 Tabs / Avatar / Select / TimePicker 同一处理：带连字符的 prop 在 Vue / Svelte ' +
        '模板里无法与原生属性区分。',
      breaking: true,
    },
    {
      topic: '文案的来源',
      verdict: '占位、清除、面板名、上/下月、今天、确定全部进 messages（**breaking**）',
      reason:
        '§6.6：组件内不出现硬编码 UI 文案。存量把「请选择日期」「今天」「确定」写在实现里，' +
        '范围模式的分隔符「~」也是。',
      breaking: true,
    },
    {
      topic: '面板方向',
      verdict: '复用 core 的 `computeTimePanelPlacement`，四框架输出 data-side / data-align',
      reason:
        '「下方放不下就向上」「右侧放不下就右对齐」是同一段纯算术，TimePicker 已经把它' +
        '抽出来了。再为日期面板写一份只会多一份边界不一致。范围模式的面板宽度传双月宽度。',
      breaking: false,
    },
    {
      topic: '退场动画',
      verdict: '只有入场（CSS keyframes）；关闭时直接卸载，不做 200ms 淡出',
      reason:
        '与 Modal / Select / TimePicker 一致。母版的淡出需要「关闭后仍渲染 + 定时器 + 二次渲染」，' +
        '四框架各写一遍是偏移高风险点，交互语义不变。',
      breaking: false,
    },
    {
      topic: '范围模式的第二个面板',
      verdict: '范围模式渲染两个 body（当月与下月），共享同一套网格函数',
      reason:
        '母版如此，也是范围选择最省点击的形态。两个 body 都由 `monthMatrix` 生成，' +
        '第二个只是 viewDate 加一个月，没有第二套逻辑。',
      breaking: false,
    },
    {
      topic: 'Vue 的 v-model',
      verdict: 'Vue 额外提供 `update:value` 与 `update:open`，其余框架只用 value + onChange',
      reason: 'v-model 是语法糖，不改变契约语义（与 Tabs / Pagination / TimePicker 一致）。',
      breaking: false,
    },
  ],
});
