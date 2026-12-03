<script lang="ts">
  /**
   * Checkbox 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 checkbox 一个组件的形态展示。
   */
  import { Checkbox } from '@animal-island/svelte';

  const options = [
    { label: '薄荷岛', value: 'mint' },
    { label: '蜜桃岛', value: 'peach' },
    { label: '珊瑚岛', value: 'coral' },
  ];

  const withDisabled = [
    { label: '可选', value: 'a' },
    { label: '禁用项', value: 'b', disabled: true },
    { label: '可选', value: 'c' },
  ];
</script>

<p class="docs-demo__label">基础用法（受控）</p>
<Checkbox {options} value={['mint']} />

<p class="docs-demo__label">size 尺寸</p>
<Checkbox {options} size="small" defaultValue={['mint']} />
<Checkbox {options} size="middle" defaultValue={['mint', 'peach']} />
<Checkbox {options} size="large" defaultValue={['coral']} />

<p class="docs-demo__label">direction=vertical</p>
<Checkbox {options} direction="vertical" defaultValue={['mint']} />

<p class="docs-demo__label">选项级禁用 / 组级禁用</p>
<div class="docs-preview__row">
  <Checkbox options={withDisabled} defaultValue={['a']} />
  <Checkbox {options} disabled />
</div>
