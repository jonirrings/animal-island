<script lang="ts">
  /**
   * Select 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Select 页面：搜索、清除、game 变体、
   * 自定义空状态、受控与禁用。
   */
  import { Select } from '@animal-island/svelte';

  const options = [
    { key: 'island', label: '彩虹岛' },
    { key: 'museum', label: '博物馆岛' },
    { key: 'music', label: '音乐岛' },
    { key: 'fishing', label: '钓鱼岛' },
    { key: 'garden', label: '园艺岛' },
  ];

  const field = 'display:flex;flex-direction:column;gap:14px;max-width:280px';

  let value = $state('museum');
</script>

<p class="docs-demo__label">基础用法 — 点击展开，方向键导航，Enter 选中</p>
<div style={field}>
  <Select {options} placeholder="选一座岛" ariaLabel="选择岛屿" />
</div>

<p class="docs-demo__label">showSearch — 触发区变成输入框，输入即过滤</p>
<div style={field}>
  <Select {options} showSearch placeholder="搜索岛屿" ariaLabel="搜索岛屿" />
  <Select
    {options}
    showSearch
    notFoundContent="没有这座岛"
    placeholder="试试输入不存在的名字"
    ariaLabel="无匹配文案"
  />
</div>

<p class="docs-demo__label">allowClear — 悬停时出现清除按钮</p>
<div style={field}>
  <Select {options} defaultValue="museum" allowClear ariaLabel="可清除的选择" />
</div>

<p class="docs-demo__label">variant="game" — 贴触发区侧边弹出</p>
<div style={field}>
  <Select {options} variant="game" defaultValue="music" ariaLabel="游戏化选择" />
</div>

<p class="docs-demo__label">受控 value + onChange</p>
<div style={field}>
  <Select {options} {value} onChange={(next) => (value = next)} ariaLabel="受控选择" />
</div>
<p class="docs-preview__note">当前选中：{value || '（空）'}</p>

<p class="docs-demo__label">禁用</p>
<div style={field}>
  <Select {options} disabled placeholder="不可选" ariaLabel="禁用的选择" />
</div>
