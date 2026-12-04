import { defineContract } from '../src/define.mjs';

/**
 * Table —— L1，数据表格。
 *
 * 存量：React `animal-island-ui/src/components/Table`（约 200 行）、
 * Vue `animal-island-vue/src/components/Table`（约 240 行）。两版都只有客户端分页、
 * 空状态、加载遮罩与斑马纹，没有排序与行选择（规划里的「排序/选择」并未实装）。
 */
export const table = defineContract({
  name: 'table',
  level: 'L1',

  parts: {
    root: 'animal-table',
    table: 'animal-table__table',
    thead: 'animal-table__thead',
    headerRow: 'animal-table__header-row',
    headerCell: 'animal-table__header-cell',
    tbody: 'animal-table__tbody',
    row: 'animal-table__row',
    cell: 'animal-table__cell',
    emptyCell: 'animal-table__empty-cell',
    emptyContent: 'animal-table__empty-content',
    emptyIcon: 'animal-table__empty-icon',
    pagination: 'animal-table__pagination',
    loading: 'animal-table__loading',
    spinner: 'animal-table__spinner',
  },

  state: {
    striped: ['data-striped'],
    scrollable: ['data-scrollable'],
    loading: ['data-loading'],
  },

  props: {
    columns: 'TableColumn[] = []',
    dataSource: 'record[] = []',
    rowKey: "string | callback = 'key'",
    striped: 'boolean = true',
    showHeader: 'boolean = true',
    rowClassName: 'string | callback?',
    onRow: 'callback?',
    loading: 'boolean = false',
    scroll: '{ x?: number | string; y?: number | string }?',
    pagination: 'false | PaginationOptions?',
    messages: 'DeepPartial<Messages.table>?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    columns: '列定义：title / dataIndex / render / width / align / style',
    dataSource: '行数据',
    rowKey: '行 key，字段名或取值函数',
    striped: '是否显示斑马纹',
    showHeader: '是否显示表头',
    rowClassName: '行类名，字符串或按行计算的函数',
    onRow: '返回透传到 tr 的属性',
    loading: '加载中：内容降透明度并盖一层遮罩',
    scroll: '传入即启用双向滚动容器',
    pagination: '分页配置；传对象开启客户端分页，false 或缺省不分页',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
  },

  messages: {
    emptyText: '暂无数据',
  },

  keyboard: [
    'Table 本身不可聚焦；分页控件是原生 button 与输入框，键盘行为见 Pagination',
  ],

  structure: {
    root: ['table', 'pagination', 'loading'],
    order:
      'root（div）> table >（thead > headerRow > headerCell × n）+ tbody（row > cell × n，' +
      '空数据时是 emptyCell > emptyContent > emptyIcon + 文案）；root 末尾是 pagination 与 loading',
    wrapper:
      'root 是 div；斑马纹行带 data-striped；根元素带 data-scrollable / data-loading；' +
      '空状态图标对读屏隐藏',
  },

  decision: [
    {
      topic: 'className 的作用位置',
      verdict: '统一作用在 root（**breaking**）',
      reason:
        'React 存量把它追加在 `<table>` 上，Vue 存量作用在外层容器。四框架其余组件的“使用方类名”' +
        '一律指 root，这里跟随统一约定；需要定制表格元素的场景用 `style` 之外的 CSS 选择器。',
      breaking: true,
    },
    {
      topic: '斑马纹的表达',
      verdict: '`data-striped`，不再拼接第二个类名（**breaking**）',
      reason: '§5.3 / §5.7：布尔状态走 data-*。',
      breaking: true,
    },
    {
      topic: '分页的归属',
      verdict: '复用各框架自己的 Pagination 组件，client 端切片',
      reason:
        '上游两版都这么做。分页控件的类名、键盘与文案已经由 Pagination 契约固定，' +
        'Table 只需把 total / current / pageSize / onChange 接上。',
      breaking: false,
    },
    {
      topic: '排序与行选择',
      verdict: '本轮不实现',
      reason:
        '规划清单里写着「排序/选择」，但两版存量都没有对应 props。凭空设计一套跨框架 API' +
        '会把范围扩大到新的交互与样式，留到明确需求时再进契约。',
      breaking: false,
    },
  ],
});
