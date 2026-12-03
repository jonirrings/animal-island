/**
 * Tabs 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 tabs 一个组件的形态展示。
 */

import { defineComponent, ref, h, type VNode } from 'vue';
import { Tabs } from '@animal-island/vue';
import { lbl } from './shared';

const tabs = [
  { key: 'overview', label: '概览', children: h('span', '概览面板：展示组件的基本用法与默认表现。') },
  { key: 'usage', label: '用法', children: h('span', '用法面板：切换标签时只渲染当前项的内容。') },
  { key: 'api', label: 'API', children: h('span', 'API 面板：props、事件与键盘行为都由契约定义。') },
];

const tabKey = ref('overview');

export default defineComponent({
  name: 'TabsExample',
  setup() {
    const tabKey = ref('overview');

    return () => [
        lbl('基础用法（方向键 / Home / End 导航）'),
        h(Tabs, { items: tabs, ariaLabel: '示例标签页' }),
        lbl('shadow=false'),
        h(Tabs, { items: tabs, ariaLabel: '无阴影', shadow: false }),
        lbl('受控 activeKey + onChange'),
        h(Tabs, {
          items: tabs,
          activeKey: tabKey.value,
          onChange: (key: string) => {
            tabKey.value = key;
          },
          ariaLabel: '受控标签页',
        }),
        h('p', { class: 'docs-preview__note' }, `当前激活：${tabKey.value}`),
        lbl('defaultActiveKey 非受控初值'),
        h(Tabs, { items: tabs, defaultActiveKey: 'usage', ariaLabel: '默认激活用法' }),
      ];
  },
});
