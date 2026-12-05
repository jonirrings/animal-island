/**
 * Input 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 input 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Input } from '@animal-island/vue';
import { SearchIcon } from '@animal-island/vue-icons';
import { lbl, grid } from './shared';

export default defineComponent({
  name: 'InputExample',
  setup() {
    // 示例页的类型约定是返回 VNode 数组，所以容器本身也是数组里的一项。
    return () => [
      h('div', { class: 'docs-demo__surface docs-demo__surface--form' }, [
        lbl('size 尺寸'),
        grid(
          { display: 'grid', gap: '8px', maxWidth: '320px' },
          h(Input, { size: 'small', placeholder: 'Small' }),
          h(Input, { size: 'middle', placeholder: 'Middle' }),
          h(Input, { size: 'large', placeholder: 'Large' }),
        ),
        lbl('allowClear'),
        grid(
          { display: 'grid', gap: '8px', maxWidth: '320px' },
          h(Input, { defaultValue: '可清除的内容', allowClear: true }),
          h(Input, { defaultValue: '禁用时不可清除', allowClear: true, disabled: true }),
        ),
        lbl('prefix / suffix'),
        grid(
          { display: 'grid', gap: '8px', maxWidth: '320px' },
          // 用插槽而不是 prefix prop：Vue 的运行时 prop 校验会把 VNode 字符串化，
          // 遇到 vnode→component 的循环引用会抛错。插槽是 Vue 的惯用写法。
          h(Input, { placeholder: '前缀图标' }, { prefix: () => h(SearchIcon, { size: 16 }) }),
          h(Input, { placeholder: '后缀文字' }, { suffix: () => '.com' }),
        ),
        lbl('status 校验状态'),
        grid(
          { display: 'grid', gap: '8px', maxWidth: '320px' },
          h(Input, { defaultValue: '校验失败', status: 'error' }),
          h(Input, { defaultValue: '需要注意', status: 'warning' }),
        ),
        lbl('shadow 投影'),
        grid({ maxWidth: '320px' }, h(Input, { placeholder: '带底部投影', shadow: true })),
        lbl('disabled 禁用'),
        grid({ maxWidth: '320px' }, h(Input, { defaultValue: '不可编辑', disabled: true })),
      ]),
    ];
  },
});
