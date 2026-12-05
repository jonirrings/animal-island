/**
 * Pagination 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Pagination 页面：基础用法（orange / teal）、
 * 总条数与每页条数切换、受控 + 快速跳转、禁用，以及 Table 的内置分页。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Pagination, Table } from '@animal-island/vue';
import { lbl } from './shared';

const columnStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '10px',
} as const;

const columns = [
  { title: '岛民', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80, align: 'center' as const },
  { title: '岛屿', dataIndex: 'island' },
];

const islanders = [
  ['Mochi', 26, '彩虹岛'],
  ['Pudding', 24, '彩虹岛'],
  ['Cream', 28, '好评岛'],
  ['Yuki', 30, '小岛'],
  ['Haru', 22, '摸鱼岛'],
  ['Kaori', 45, '小岛'],
  ['Momo', 38, '博物馆岛'],
  ['Rin', 35, '艺术品岛'],
  ['Sora', 29, '拍照岛'],
  ['Hana', 60, '萝卜岛'],
  ['Hoshi', 18, '夜光岛'],
  ['Koko', 33, '鞋岛'],
].map(([name, age, island], index) => ({
  key: String(index + 1),
  name,
  age,
  island,
}));

const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'PaginationExample',
  setup() {
    const page = ref(1);
    const pageSize = ref(10);

    return (): VNode[] => [
      lbl('基础用法'),
      h('div', { style: columnStyle }, [
        note('orange（默认）'),
        h(Pagination, { total: 85, defaultPageSize: 10, defaultCurrent: 4 }),
        note('teal'),
        h(Pagination, { total: 85, defaultPageSize: 10, defaultCurrent: 4, variant: 'teal' }),
      ]),

      lbl('总条数 + 每页条数切换'),
      h(Pagination, {
        total: 85,
        defaultCurrent: 3,
        showTotal: true,
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50],
      }),

      lbl('快速跳转（受控）'),
      h(Pagination, {
        total: 500,
        current: page.value,
        pageSize: pageSize.value,
        showTotal: true,
        showQuickJumper: true,
        'onUpdate:current': (value: number) => {
          page.value = value;
        },
        'onUpdate:pageSize': (value: number) => {
          pageSize.value = value;
        },
        onChange: (next: number, size: number) => {
          page.value = next;
          pageSize.value = size;
        },
      }),
      note(`当前第 ${page.value} 页，每页 ${pageSize.value} 条`),

      lbl('禁用'),
      h(Pagination, { total: 85, defaultCurrent: 4, disabled: true }),

      lbl('配合 Table（pagination 属性）'),
      h(Table, {
        columns,
        dataSource: islanders,
        pagination: {
          defaultPageSize: 5,
          showTotal: true,
          showSizeChanger: true,
          pageSizeOptions: [5, 10, 20],
        },
      }),
    ];
  },
});
