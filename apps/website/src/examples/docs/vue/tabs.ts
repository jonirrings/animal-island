/**
 * Tabs 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Tabs：
 * shadow 阴影控制 → 非受控模式 → 受控模式。
 * 参考站的 leafAnimation 小节不在契约里（四框架都不接受该 prop），故不移植。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Tabs } from '@animal-island/vue';
import { lbl, r } from './shared';

const tabs = [
  { key: 'a', label: '鱼类', children: '鲈鱼、鲷鱼、河童...' },
  { key: 'b', label: '昆虫', children: '蝴蝶、瓢虫、蜻蜓...' },
  { key: 'c', label: '海洋生物', children: '海星、珊瑚、小丑鱼...' },
];

export default defineComponent({
  name: 'TabsExample',
  setup() {
    const activeKey = ref('a');

    return (): VNode[] => [
      lbl('shadow 阴影控制'),
      r(
        h(Tabs, { items: tabs, ariaLabel: '带阴影标签页', defaultActiveKey: 'a' }),
        h(Tabs, { items: tabs, ariaLabel: '无阴影标签页', defaultActiveKey: 'a', shadow: false }),
      ),
      lbl('非受控模式（defaultActiveKey）'),
      h(Tabs, { items: tabs, ariaLabel: '非受控标签页', defaultActiveKey: 'b' }),
      lbl('受控模式（activeKey + onChange）'),
      h(Tabs, {
        items: tabs,
        ariaLabel: '受控标签页',
        activeKey: activeKey.value,
        onChange: (key: string) => {
          activeKey.value = key;
        },
      }),
      h('p', { class: 'docs-preview__note' }, `当前选中：${tabs.find((item) => item.key === activeKey.value)?.label}`),
    ];
  },
});
