<script lang="ts">
  /**
   * Input 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 input 一个组件的形态展示。
   */
  import { Input } from '@animal-island/svelte';
  import { SearchIcon } from '@animal-island/svelte-icons';
  import { field } from './shared';
</script>

{#snippet iconSearch()}<SearchIcon size={16} />{/snippet}
{#snippet suffixCom()}.com{/snippet}

<div class="docs-demo__surface docs-demo__surface--form">

<p class="docs-demo__label">size 尺寸</p>
<div style={field}>
  <Input size="small" placeholder="Small" />
  <Input size="middle" placeholder="Middle" />
  <Input size="large" placeholder="Large" />
</div>
<p class="docs-demo__label">allowClear</p>
<div style={field}>
  <Input defaultValue="可清除的内容" allowClear />
  <Input defaultValue="禁用时不可清除" allowClear disabled />
</div>
<p class="docs-demo__label">prefix / suffix</p>
<div style={field}>
  <Input placeholder="前缀图标" prefix={iconSearch} />
  <Input placeholder="后缀文字" suffix={suffixCom} />
</div>
<p class="docs-demo__label">status 校验状态</p>
<div style={field}>
  <Input defaultValue="校验失败" status="error" />
  <Input defaultValue="需要注意" status="warning" />
</div>
<p class="docs-demo__label">shadow 投影</p>
<div style="max-width:320px">
  <Input placeholder="带底部投影" shadow />
</div>
<p class="docs-demo__label">disabled 禁用</p>
<div style="max-width:320px">
  <Input defaultValue="不可编辑" disabled />
</div>
</div>
