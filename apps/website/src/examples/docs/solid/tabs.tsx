/**
 * Tabs 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 tabs 一个组件的形态展示。
 */

import { Tabs } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const tabs = [
  { key: 'overview', label: '概览', children: '概览面板：展示组件的基本用法与默认表现。' },
  { key: 'usage', label: '用法', children: '用法面板：切换标签时只渲染当前项的内容。' },
  { key: 'api', label: 'API', children: 'API 面板：props、事件与键盘行为都由契约定义。' },
];

export default function TabsExample() {
  return (
    <>
      {label('基础用法（方向键 / Home / End 导航）')}
      <Tabs items={tabs} ariaLabel="示例标签页" />
      {label('shadow=false')}
      <Tabs items={tabs} ariaLabel="无阴影" shadow={false} />
      <ControlledTabs />
    </>
  );
}

function ControlledTabs(): JSX.Element {
  const [activeKey, setActiveKey] = createSignal('overview');
  return (
    <>
      {label('受控 activeKey + onChange')}
      <Tabs items={tabs} activeKey={activeKey()} onChange={setActiveKey} ariaLabel="受控标签页" />
      <p class="docs-preview__note">当前激活：{activeKey()}</p>
      {label('defaultActiveKey 非受控初值')}
      <Tabs items={tabs} defaultActiveKey="usage" ariaLabel="默认激活用法" />
    </>
  );
}
