/**
 * Pagination 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Pagination 页面：非受控、总条数与每页条数切换、
 * 受控 + 快速跳转、禁用与两种配色。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Pagination } from '@animal-island/vue';
import { lbl, grid } from './shared';

const column = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '10px' };
const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'PaginationExample',
  setup() {
    const page = ref(1);
    const pageSize = ref(10);

    return (): VNode[] => [
      lbl('基础用法（非受控，defaultCurrent 从第 4 页开始）'),
      grid(
        column,
        h(Pagination, { total: 85, defaultPageSize: 10, defaultCurrent: 4 }),
        lbl('variant="teal"'),
        h(Pagination, { total: 85, defaultPageSize: 10, defaultCurrent: 4, variant: 'teal' }),
      ),

      lbl('总条数 + 每页条数切换'),
      h(Pagination, {
        total: 85,
        defaultCurrent: 3,
        showTotal: true,
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50],
      }),

      lbl('受控 + 快速跳转'),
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
      }),
      note(`当前第 ${page.value} 页，每页 ${pageSize.value} 条`),

      lbl('禁用'),
      h(Pagination, { total: 85, defaultCurrent: 4, disabled: true }),
    ];
  },
});
