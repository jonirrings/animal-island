import { defineContract } from '../src/define.mjs';

/**
 * Select —— L2，浮层族的第一个带定位的组件。
 *
 * 存量：React `animal-island-ui/src/components/Select`（441 行）、
 * Vue `animal-island-vue/src/components/Select`（415 行，没有 variant）。
 *
 * 与 Tooltip 的区别是它**需要测量**：下拉向上还是向下、game 变体向左侧弹还是向右侧弹，
 * 取决于触发区在视口里的位置。判断收进 core 的 `computeDropdownGeometry`，
 * 四框架只把结果写成 `data-side` / `data-align`，位置由 CSS 决定。
 *
 * 过滤与键盘索引同样收进 core 的 `select.ts`：同一组 options 在四个框架里
 * 必须滤出同一批、方向键必须走到同一项。
 */
export const select = defineContract({
  name: 'select',
  level: 'L2',

  parts: {
    root: 'animal-select',
    trigger: 'animal-select__trigger',
    value: 'animal-select__value',
    search: 'animal-select__search',
    clear: 'animal-select__clear',
    arrow: 'animal-select__arrow',
    dropdown: 'animal-select__dropdown',
    option: 'animal-select__option',
    optionDot: 'animal-select__option-dot',
    pill: 'animal-select__pill',
    notFound: 'animal-select__not-found',
  },

  state: {
    open: ['data-state=open'],
    closed: ['data-state=closed'],
    disabled: ['data-disabled'],
    placeholder: ['data-placeholder'],
    active: ['data-active'],
    selected: ['data-selected'],
  },

  props: {
    options:
      '{ key: string; label: string }[]',
    value: 'string?',
    defaultValue: "string = ''",
    onChange: 'callback?',
    placeholder: 'string?',
    disabled: 'boolean = false',
    variant: "'default' | 'game' = 'default'",
    allowClear: 'boolean = false',
    onClear: 'callback?',
    showSearch: 'boolean = false',
    filterOption: 'boolean | callback = true',
    optionFilterProp: "'key' | 'label' = 'label'",
    onSearch: 'callback?',
    notFoundContent: 'node',
    messages: 'DeepPartial<Messages.select>?',
    ariaLabel: 'string?',
    ariaLabelledby: 'string?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    options: '选项列表；每项是 { key, label }',
    value: '当前值（受控）；缺省时组件自己维护',
    defaultValue: '非受控的初始值',
    onChange: '值变化时触发 (key)；清空时传空串',
    placeholder: '未选中时的提示文案；缺省取 messages.placeholder',
    disabled: '禁用全部交互',
    variant: 'default 正下方展开；game 贴触发区侧边弹出',
    allowClear: '悬停时显示清除按钮',
    onClear: '点击清除时触发',
    showSearch: '触发区变成输入框，输入即过滤',
    filterOption: '过滤规则：true 按 optionFilterProp 匹配，false 不过滤，函数自行判定',
    optionFilterProp: 'filterOption 为 true 时参与匹配的字段',
    onSearch: '搜索词变化时触发；收起时以空串通知',
    notFoundContent: '无匹配时的内容；缺省取 messages.notFound',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    ariaLabel: '无可见 label 时的无障碍名',
    ariaLabelledby: '关联外部可见 label 的 id',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
  },

  messages: {
    placeholder: '请选择',
    notFound: '暂无数据',
    clearAria: '清除',
  },

  keyboard: [
    'closed: Enter / Space / ArrowDown / ArrowUp open the dropdown',
    'ArrowDown / ArrowUp move the highlight and wrap at both ends',
    'Home / End jump to the first / last visible option',
    'Enter selects the highlighted option (Space too, except in search mode)',
    'Escape clears the search term first, then closes on the next press',
    'focus returns to the trigger after select, clear or close',
  ],

  structure: {
    root: ['trigger', 'dropdown'],
    trigger: ['value', 'search', 'clear', 'arrow'],
    order:
      'root > trigger（role=combobox 或含搜索 input）> value / search, clear, arrow；' +
      'open 时 root 内追加 dropdown（role=listbox）> option* / notFound',
    wrapper:
      'root 是 position: relative 的容器；dropdown 绝对定位在 root 内，不做 portal',
  },

  decision: [
    {
      topic: '浮层方向的归属',
      verdict: '方向判断进 `@animal-island/core` 的 `computeDropdownGeometry`，四框架输出 data-side / data-align',
      reason:
        '「下方放不下就向上」「game 右侧放不下就左侧弹」是纯算术，但四份手写必然在边界上分叉' +
        '（相等时选哪边、面板宽度估多少）。方向进 core，样式仍由 CSS 的 [data-side] / [data-align] 负责。',
      breaking: false,
    },
    {
      topic: 'default 变体的横向定位',
      verdict: '与触发区同宽、贴左展开；不再按内容宽度居中，也不做越界修正（**breaking**）',
      reason:
        '存量按 max-content 宽度居中，挂载后再测一次视口、越界时改贴边 —— 四框架都要重复这段' +
        '挂载后测量与二次定位。同宽贴左是下拉最稳的形态，天然不会越界，也不需要测量宽度。' +
        '视觉上由一个居中的内容宽气泡变成与触发区同宽的面板。',
      breaking: true,
    },
    {
      topic: '状态表达',
      verdict: 'data-state / data-disabled / data-placeholder / data-active / data-selected（**breaking**）',
      reason:
        '§5.3：布尔状态与列表项状态一律 data-*。存量用 styles.open / styles.active 拼接类名，' +
        'Vue 侧又是另一套命名。',
      breaking: true,
    },
    {
      topic: '清除按钮的可访问名',
      verdict: 'clearAriaLabel prop 删除，改 messages.clearAria（**breaking**）',
      reason:
        '与 Input 的 input.clearAria 同一处理：§6.6 要求组件内无硬编码 UI 文案，' +
        '而单组件文案走 messages 即可，不额外保留一个同义 prop。',
      breaking: true,
    },
    {
      topic: 'aria 属性命名',
      verdict: "存量 `'aria-label'` / `'aria-labelledby'` prop 改为 ariaLabel / ariaLabelledby（**breaking**）",
      reason:
        'Tabs / Avatar 的前例：带连字符的 prop 在 Vue 模板里要写成 :aria-label，' +
        '在 Svelte 里与原生属性混在一起无法区分。统一成驼峰后四框架签名一致。',
      breaking: true,
    },
    {
      topic: 'notFoundContent 的类型',
      verdict: '保留 node；缺省取 messages.notFound',
      reason:
        '§4.4 规则 1（行为取并集）：React 接受节点，Vue 只接受字符串 + 插槽。' +
        '统一为 node（Vue 用 slot / prop，Svelte 用 snippet），默认文案仍在 messages 里。',
      breaking: false,
    },
    {
      topic: 'Vue 的 v-model',
      verdict: 'Vue 额外提供 update:value，其余框架只用 value + onChange',
      reason:
        '与 Tabs / Pagination 的先例一致：v-model 是语法糖，不改变契约语义。',
      breaking: false,
    },
    {
      topic: 'game 变体的垂直位置',
      verdict: '空间充裕时面板与触发区垂直居中（data-side=center），否则上贴或下贴',
      reason:
        '两版母版都在 JS 里算位置，game 的默认分支是 `top: 50% + translateY(-50%)`，' +
        '只有上下放不下时才退回贴边。本仓把这三档收敛成 data-side，四框架仍只输出属性、' +
        '位置交给 CSS。早期实现只有 below / above 两档，会把面板按到触发区的一角。',
      breaking: false,
    },
  ],
});
