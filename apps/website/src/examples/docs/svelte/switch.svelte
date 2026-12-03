<script lang="ts">
  /**
   * Switch 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 switch 一个组件的形态展示。
   */
  import { Switch } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">基础用法</p>
<div class="docs-preview__row">
  <Switch aria-label="基础开关" />
  <Switch aria-label="默认打开" defaultChecked />
</div>

<p class="docs-demo__label">size 尺寸（default / small）</p>
<div class="docs-preview__row">
  <Switch aria-label="默认尺寸" defaultChecked />
  <Switch aria-label="小尺寸" size="small" defaultChecked />
</div>

<p class="docs-demo__label">checkedChildren / unCheckedChildren</p>
<Switch aria-label="带文案" checkedChildren="开" unCheckedChildren="关" defaultChecked />

<p class="docs-demo__label">disabled / loading</p>
<div class="docs-preview__row">
  <Switch aria-label="禁用" disabled defaultChecked />
  <Switch aria-label="加载中" loading />
</div>
