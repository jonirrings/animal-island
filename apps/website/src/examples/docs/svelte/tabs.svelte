<script lang="ts">
  /**
   * Tabs 组件的文档示例。
   *
   * 段落顺序对齐参考站 animal-island-ui/demo/components/Tabs：
   * shadow 阴影控制 → 非受控模式 → 受控模式。
   * 参考站的 leafAnimation 小节不在契约里（四框架都不接受该 prop），故不移植。
   */
  import { Tabs } from '@animal-island/svelte';

  const tabs = [
    { key: 'a', label: '鱼类', children: '鲈鱼、鲷鱼、河童...' },
    { key: 'b', label: '昆虫', children: '蝴蝶、瓢虫、蜻蜓...' },
    { key: 'c', label: '海洋生物', children: '海星、珊瑚、小丑鱼...' },
  ];

  let activeKey = $state('a');
</script>

<p class="docs-demo__label">shadow 阴影控制</p>
<div class="docs-preview__row">
  <Tabs items={tabs} ariaLabel="带阴影标签页" defaultActiveKey="a" />
  <Tabs items={tabs} ariaLabel="无阴影标签页" defaultActiveKey="a" shadow={false} />
</div>

<p class="docs-demo__label">非受控模式（defaultActiveKey）</p>
<Tabs items={tabs} ariaLabel="非受控标签页" defaultActiveKey="b" />

<p class="docs-demo__label">受控模式（activeKey + onChange）</p>
<Tabs
  items={tabs}
  ariaLabel="受控标签页"
  activeKey={activeKey}
  onChange={(key) => (activeKey = key)}
/>
<p class="docs-preview__note">当前选中：{tabs.find((item) => item.key === activeKey)?.label}</p>
