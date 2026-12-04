import { defineContract } from '../src/define.mjs';

/**
 * Pagination —— L1，分页。
 *
 * 存量：React `animal-island-ui/src/components/Pagination`（约 300 行）、
 * Vue `animal-island-vue/src/components/Pagination`（约 260 行）。两版 API 基本一致，
 * 差异在事件命名：Vue 走 v-model:current / v-model:pageSize + change，
 * React 走 current / pageSize + onChange。
 *
 * 页码序列、页数计算与文案模板都放进 core：同一组 total / pageSize / current
 * 必须切出同一串页码。
 */
export const pagination = defineContract({
  name: 'pagination',
  level: 'L1',

  parts: {
    root: 'animal-pagination',
    total: 'animal-pagination__total',
    prev: 'animal-pagination__prev',
    next: 'animal-pagination__next',
    item: 'animal-pagination__item',
    ellipsis: 'animal-pagination__ellipsis',
    sizeChanger: 'animal-pagination__size-changer',
    sizeTrigger: 'animal-pagination__size-trigger',
    caret: 'animal-pagination__caret',
    sizeList: 'animal-pagination__size-list',
    sizeOption: 'animal-pagination__size-option',
    jumper: 'animal-pagination__jumper',
    jumperInput: 'animal-pagination__jumper-input',
  },

  state: {
    active: ['data-active'],
    open: ['data-open'],
    disabled: ['data-disabled'],
  },

  props: {
    total: 'number',
    current: 'number?',
    defaultCurrent: 'number = 1',
    pageSize: 'number?',
    defaultPageSize: 'number = 10',
    showSizeChanger: 'boolean = false',
    pageSizeOptions: 'number[] = [10, 20, 50, 100]',
    showQuickJumper: 'boolean = false',
    showTotal: 'boolean = false',
    disabled: 'boolean = false',
    variant: "'orange' | 'teal' = 'orange'",
    onChange: 'callback?',
    onShowSizeChange: 'callback?',
    messages: 'DeepPartial<Messages.pagination>?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    total: '数据总数',
    current: '当前页（受控）；缺省时组件自己维护',
    defaultCurrent: '非受控的初始页',
    pageSize: '每页条数（受控）；缺省时组件自己维护',
    defaultPageSize: '非受控的初始每页条数',
    showSizeChanger: '是否显示每页条数切换器',
    pageSizeOptions: '可选的每页条数',
    showQuickJumper: '是否显示快速跳转输入框',
    showTotal: '是否显示总条数文本',
    disabled: '禁用全部交互',
    variant: '配色：orange 琥珀 / teal 青',
    onChange: '页码或每页条数变化时触发 (page, pageSize)',
    onShowSizeChange: '每页条数变化时触发 (current, size)',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },

  messages: {
    ariaLabel: '分页',
    prev: '上一页',
    next: '下一页',
    total: '共 {total} 条',
    sizeChanger: '每页 {size} 条，{size} 条/页',
    sizeList: '选择每页条数',
    sizeOption: '{size} 条/页',
    jumpTo: '跳转到指定页',
    jumpPrefix: '跳至',
    jumpSuffix: '页',
  },

  keyboard: [
    '页码、上一页、下一页与每页条数触发器都是原生 button：Enter 与 Space 激活',
    '每页条数列表展开后按 Escape 关闭',
    '快速跳转输入框按 Enter 或失焦跳页；非数字字符被过滤',
  ],

  structure: {
    root: ['total', 'prev', 'item', 'ellipsis', 'next', 'sizeChanger', 'jumper'],
    order:
      'root（nav，aria-label）> total? + prev + 页码/省略号序列 + next + ' +
      'sizeChanger?（sizeTrigger + sizeList > sizeOption × n）+ jumper?（jumperInput）',
    wrapper:
      'root 是 nav，当前页按钮带 aria-current="page" 与 data-active；' +
      '省略号对读屏隐藏；每页条数列表是 role=listbox，选项是 role=option',
  },

  decision: [
    {
      topic: '页码序列的归属',
      verdict: '页数计算、收敛与序列生成全部放 `@animal-island/core`',
      reason:
        '「当前页邻域 + 首尾页 + 省略号」是纯函数，但分支多。写四遍必然出现' +
        '边界不一致（第 3 页与第 4 页的省略号位置、末页的邻域宽度）。',
      breaking: false,
    },
    {
      topic: '布尔状态的表达',
      verdict: '`data-active` / `data-open` / `data-disabled`（**breaking**）',
      reason:
        '§5.3 / §5.7：随交互翻转的布尔状态走 data-*。Vue 存量用' +
        '`__item--active` / `__size-trigger--open` / `--disabled` 三个修饰符类名。',
      breaking: true,
    },
    {
      topic: '文案模板',
      verdict: 'messages 里用 `{total}` / `{size}` 占位，组件用 core 的 `fillTemplate` 展开',
      reason:
        '「共 N 条」「每页 N 条」既出现在可见文本，也出现在可访问名里。' +
        '契约的 messages 只能是静态字符串，占位约定让使用方能整句替换而不是拼接。',
      breaking: false,
    },
    {
      topic: 'pageSize 的非正数取值',
      verdict: '`pageSize <= 0` 视为 1',
      reason:
        '上游直接用它做除数：传 0 得到 Infinity 页，页码序列变成无限循环。' +
        '缺省值仍是 10，只有显式传非正数才会走到兜底。',
      breaking: false,
    },
    {
      topic: '受控判断',
      verdict: '以 `current === undefined` / `pageSize === undefined` 判定是否受控',
      reason:
        '两版存量的做法一致。受控时组件只回调不写内部状态，使用方不更新 prop 则高亮不动。',
      breaking: false,
    },
    {
      topic: 'Vue 的 v-model',
      verdict: 'Vue 额外提供 `update:current` / `update:pageSize` 事件',
      reason:
        'v-model 只是受控写法的语法糖，与 `onChange` 并存不改变契约。' +
        'Tabs 的 `modelValue` 已有同样先例。',
      breaking: false,
    },
  ],
});
