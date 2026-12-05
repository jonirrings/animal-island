/**
 * Tabs 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Tabs：
 * shadow 阴影控制 → 非受控模式 → 受控模式。
 * 参考站的 leafAnimation 小节不在契约里（四框架都不接受该 prop），故不移植。
 */
import { Tabs } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

const tabs = [
  { key: 'a', label: '鱼类', children: '鲈鱼、鲷鱼、河童...' },
  { key: 'b', label: '昆虫', children: '蝴蝶、瓢虫、蜻蜓...' },
  { key: 'c', label: '海洋生物', children: '海星、珊瑚、小丑鱼...' },
];

export default function TabsExample(): JSX.Element {
  const [activeKey, setActiveKey] = createSignal('a');

  return (
    <>
      {label('shadow 阴影控制')}
      {row(
        <>
          <Tabs items={tabs} ariaLabel="带阴影标签页" defaultActiveKey="a" />
          <Tabs items={tabs} ariaLabel="无阴影标签页" defaultActiveKey="a" shadow={false} />
        </>,
      )}
      {label('非受控模式（defaultActiveKey）')}
      <Tabs items={tabs} ariaLabel="非受控标签页" defaultActiveKey="b" />
      {label('受控模式（activeKey + onChange）')}
      <Tabs items={tabs} ariaLabel="受控标签页" activeKey={activeKey()} onChange={setActiveKey} />
      <p class="docs-preview__note">当前选中：{tabs.find((item) => item.key === activeKey())?.label}</p>
    </>
  );
}
