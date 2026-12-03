<script lang="ts">
  /**
   * Tabs 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 tabs 一个组件的形态展示。
   */
  import { Tabs } from '@animal-island/svelte';

  let tabKey = $state('overview');
</script>

{#snippet tabOverview()}概览面板：展示组件的基本用法与默认表现。{/snippet}
{#snippet tabUsage()}用法面板：切换标签时只渲染当前项的内容。{/snippet}
{#snippet tabApi()}API 面板：props、事件与键盘行为都由契约定义。{/snippet}

<p class="docs-demo__label">基础用法（方向键 / Home / End 导航）</p>
<Tabs
  ariaLabel="示例标签页"
  items={[
    { key: 'overview', label: '概览', children: tabOverview },
    { key: 'usage', label: '用法', children: tabUsage },
    { key: 'api', label: 'API', children: tabApi },
  ]}
/>
<p class="docs-demo__label">shadow=false</p>
<Tabs
  ariaLabel="无阴影"
  shadow={false}
  items={[
    { key: 'overview', label: '概览', children: tabOverview },
    { key: 'usage', label: '用法', children: tabUsage },
    { key: 'api', label: 'API', children: tabApi },
  ]}
/>
<p class="docs-demo__label">受控 activeKey + onChange</p>
<Tabs
  ariaLabel="受控标签页"
  activeKey={tabKey}
  onChange={(key) => (tabKey = key)}
  items={[
    { key: 'overview', label: '概览', children: tabOverview },
    { key: 'usage', label: '用法', children: tabUsage },
    { key: 'api', label: 'API', children: tabApi },
  ]}
/>
<p class="docs-preview__note">当前激活：{tabKey}</p>
<p class="docs-demo__label">defaultActiveKey 非受控初值</p>
<Tabs
  ariaLabel="默认激活用法"
  defaultActiveKey="usage"
  items={[
    { key: 'overview', label: '概览', children: tabOverview },
    { key: 'usage', label: '用法', children: tabUsage },
    { key: 'api', label: 'API', children: tabApi },
  ]}
/>
