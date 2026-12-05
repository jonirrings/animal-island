<script lang="ts">
  /**
   * Switch 组件的文档示例。
   *
   * 段落顺序对齐参考站 animal-island-ui/demo/components/Switch：
   * 基础用法（受控 + ON / OFF）→ checkedChildren / unCheckedChildren → size → disabled / loading。
   */
  import { Switch } from '@animal-island/svelte';

  let checked = $state(false);
</script>

<p class="docs-demo__label">基础用法（受控）</p>
<div class="docs-preview__row">
  <Switch aria-label="基础开关" {checked} onChange={(value) => (checked = value)} />
  <span style="font-size:13px">{checked ? 'ON' : 'OFF'}</span>
</div>

<p class="docs-demo__label">checkedChildren / unCheckedChildren 自定义文案</p>
<div class="docs-preview__row">
  <Switch aria-label="带文案（开）" checkedChildren="开" unCheckedChildren="关" defaultChecked />
  <Switch aria-label="带文案（关）" checkedChildren="开" unCheckedChildren="关" />
</div>

<p class="docs-demo__label">size 尺寸（default / small）</p>
<div class="docs-preview__row">
  <Switch aria-label="默认尺寸" defaultChecked />
  <Switch aria-label="小尺寸" size="small" defaultChecked />
</div>

<p class="docs-demo__label">disabled / loading 状态</p>
<div class="docs-preview__row">
  <Switch aria-label="禁用" disabled />
  <Switch aria-label="加载中" loading defaultChecked />
</div>
