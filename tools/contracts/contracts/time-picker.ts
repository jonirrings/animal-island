import { defineContract } from '../src/define.mjs';

/**
 * TimePicker —— L2，时间选择。
 *
 * 存量：React `animal-island-ui/src/components/TimePicker`（613 行）、
 * Vue `animal-island-vue/src/components/TimePicker`（840 行）。
 *
 * 它看着像滚轮，实际是「时 / 分 / 秒三列可点列表 + 打开时把选中项滚到中央」，
 * 没有自定义拖拽或吸附手势 —— 成本主要在解析与格式化的严格性，以及面板方向。
 *
 * 值的形态两版一致：`HH:mm:ss` 字符串（清空态 `null`），不是 Date、不是对象。
 * 解析、序列化、列项、滚动偏移与面板方向全部进 `@animal-island/core` 的
 * `timePicker.ts`；`format` 的 token 展开复用 Time 组件的 `time.ts`。
 */
export const timePicker = defineContract({
  name: 'time-picker',
  level: 'L2',

  parts: {
    root: 'animal-time-picker',
    trigger: 'animal-time-picker__trigger',
    value: 'animal-time-picker__value',
    clear: 'animal-time-picker__clear',
    icon: 'animal-time-picker__icon',
    panel: 'animal-time-picker__panel',
    columns: 'animal-time-picker__columns',
    column: 'animal-time-picker__column',
    columnTitle: 'animal-time-picker__column-title',
    list: 'animal-time-picker__list',
    option: 'animal-time-picker__option',
    footer: 'animal-time-picker__footer',
    now: 'animal-time-picker__now',
    confirm: 'animal-time-picker__confirm',
  },

  state: {
    open: ['data-state=open'],
    closed: ['data-state=closed'],
    disabled: ['data-disabled'],
    placeholder: ['data-placeholder'],
    selected: ['data-selected'],
  },

  props: {
    value: 'string | null?',
    defaultValue: 'string?',
    onChange: 'callback?',
    placeholder: 'string?',
    disabled: 'boolean = false',
    allowClear: 'boolean = false',
    size: "'small' | 'middle' | 'large' = 'middle'",
    status: "'error' | 'warning'?",
    format: "string = 'HH:mm:ss'",
    hourStep: 'number = 1',
    minuteStep: 'number = 1',
    secondStep: 'number = 1',
    open: 'boolean?',
    onOpenChange: 'callback?',
    messages: 'DeepPartial<Messages.timePicker>?',
    ariaLabel: 'string?',
    ariaLabelledby: 'string?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '当前时间，`HH:mm:ss`；清空态传 null。缺省时组件自己维护',
    defaultValue: '非受控的初始时间',
    onChange: '值变化时触发；清空时收到 null，点确定时才提交',
    placeholder: '未选中时的提示文案；缺省取 messages.placeholder',
    disabled: '禁用全部交互',
    allowClear: '有值时显示清除按钮',
    size: '触发区高度与字号',
    status: '校验状态，只影响触发区描边',
    format: '展示格式，支持时间 token（HH / H / hh / h / mm / m / ss / s / A / a）；含裸 ss 时显示秒列',
    hourStep: '小时列步进',
    minuteStep: '分钟列步进',
    secondStep: '秒列步进',
    open: '展开状态（受控）；缺省时组件自己维护',
    onOpenChange: '展开状态变化时触发',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    ariaLabel: '无可见 label 时的无障碍名',
    ariaLabelledby: '关联外部可见 label 的 id',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
  },

  messages: {
    placeholder: '请选择时间',
    clearAria: '清除时间',
    panelAria: '选择时间',
    now: '此刻',
    confirm: '确定',
    hourUnit: '时',
    minuteUnit: '分',
    secondUnit: '秒',
  },

  keyboard: [
    'closed: Enter / Space / ArrowDown / ArrowUp open the panel',
    'Escape closes the panel and returns focus to the trigger',
    'Enter on the trigger confirms the pending time and closes the panel',
    'each column option is a button; Enter / Space selects it, which updates the pending value only',
    'focus moving out of the root closes the panel',
  ],

  structure: {
    root: ['trigger', 'panel'],
    trigger: ['value', 'clear', 'icon'],
    order:
      'root > trigger（role=combobox，aria-haspopup=dialog）> value / clear + icon；' +
      'open 时 root 内追加 panel（role=dialog）> columns（column > columnTitle + list > option*）+ footer（now + confirm）',
    wrapper:
      'root 是 position: relative 的容器；panel 绝对定位，方向由 data-side / data-align 交给 CSS，不做 portal',
  },

  decision: [
    {
      topic: '值的形态',
      verdict: '`HH:mm:ss` 字符串；清空态 null（两版一致，不改）',
      reason:
        '§4.4：两版一致的不动。改成 Date 或对象会破坏存量调用方，也会把时区问题引入一个' +
        '本来没有日期的组件。',
      breaking: false,
    },
    {
      topic: '解析的严格性',
      verdict: '在 core 里实现严格解析，不引入 dayjs（**行为澄清**）',
      reason:
        '上游用 `dayjs(..., formats, true)` 严格解析，拒绝 24:00 / 09:60 这类越界值。' +
        '为这一个用法给四个包各加 dayjs 不值得；core 的正则同时校验字段范围。' +
        '接受 1–2 位字段、秒可省略，与存量宽松度一致。',
      breaking: false,
    },
    {
      topic: 'format 的 token 展开',
      verdict: '复用 Time 组件的 `formatTime`（同一套 token 表）',
      reason:
        '同一个 `format` 在 Time 与 TimePicker 里必须输出同一串，否则两个组件的格式说明会互相矛盾。' +
        '`[literal]` 转义、12 小时制与 AM/PM 都已在那份实现里。',
      breaking: false,
    },
    {
      topic: '秒列的开关',
      verdict: '`format` 含未转义的 `ss` 时显示秒列，否则两列',
      reason:
        '与存量的 `hasSeconds` 一致：`[ss]` 是字面量不算，单个 `s` 只影响格式串不影响列数。' +
        '两列面板宽度收窄，因此这同时决定了 `data-columns` 与面板宽度。',
      breaking: false,
    },
    {
      topic: '面板方向',
      verdict: 'core 的 `computeTimePanelPlacement`；四框架输出 data-side / data-align',
      reason:
        '「下方放不下就向上」「右侧放不下就右对齐」是纯算术。与 Select 的' +
        '`computeDropdownGeometry` 分开：那个下拉与触发区同宽、恒贴左；这个面板固定宽度、可能右对齐。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict: 'data-state / data-disabled / data-placeholder / data-selected（**breaking**）',
      reason:
        '§5.3：布尔与列表选中状态一律 data-*。存量的 `trigger-open`、`optionSelected` 是第二套类名。' +
        '`size`、`status` 与「两列 / 三列」是 props 直接派生的静态变体，仍用修饰符（§5.2）：' +
        '`--small|--middle|--large`、`--error|--warning`、`--two-columns`。',
      breaking: true,
    },
    {
      topic: '文案的来源',
      verdict: '「此刻 / 确定 / 清除时间」与三个列标题移入 messages（**breaking** 于 aria-label）',
      reason:
        '§6.6：组件内不出现硬编码 UI 文案。存量把「清除时间」「选择时间」写死在 JSX 里，' +
        '列标题「时 / 分 / 秒」也是。',
      breaking: true,
    },
    {
      topic: 'aria 属性命名',
      verdict: "存量 `'aria-label'` / `'aria-labelledby'` 改为 ariaLabel / ariaLabelledby（**breaking**）",
      reason: '与 Tabs / Avatar / Select 同一处理：带连字符的 prop 在 Vue / Svelte 模板里无法与原生属性区分。',
      breaking: true,
    },
    {
      topic: '受控展开状态',
      verdict: '保留 `open` + `onOpenChange`，Vue 额外提供 `v-model:open`',
      reason:
        '§4.4 规则 1（行为取并集）：React 有受控展开，Vue 没有。补齐到四框架，' +
        'Vue 的 v-model 作为额外语法糖（与 Tabs / Pagination / Drawer 一致）。',
      breaking: false,
    },
    {
      topic: '入场 / 退场动画',
      verdict: '只有入场（CSS keyframes）；关闭时直接卸载，不做退场',
      reason:
        '退场需要「关闭后仍渲染 + 200ms 定时器 + 二次渲染」，四框架各写一遍是偏移高风险点，' +
        '而 Modal 与 Select 在仓里已经确立了「直接卸载 + keyframes 入场」的先例。' +
        '与存量的差别只是少了 200ms 淡出，交互语义不变。',
      breaking: false,
    },
    {
      topic: '提交时机',
      verdict: '点击列项只改待选值，点「确定」或按 Enter 才触发 onChange',
      reason:
        '与存量一致：触发区在展开时显示待选值，让用户先看效果。若每次点击都提交，' +
        '受控用法下外部会收到一串中间值。',
      breaking: false,
    },
  ],
});
