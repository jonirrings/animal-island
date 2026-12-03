<script lang="ts">
  /**
   * Radio 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 radio 一个组件的形态展示。
   */
  import { Radio } from '@animal-island/svelte';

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

<p class="docs-demo__label">水平排列（方向键切换）</p>
<Radio {options} defaultValue="mint" />

<p class="docs-demo__label">size 尺寸</p>
<Radio {options} size="small" defaultValue="mint" />
<Radio {options} size="middle" defaultValue="peach" />
<Radio {options} size="large" defaultValue="coral" />

<p class="docs-demo__label">direction=vertical</p>
<Radio {options} direction="vertical" defaultValue="peach" />

<p class="docs-demo__label">选项级禁用 / 组级禁用</p>
<div class="docs-preview__row">
  <Radio options={withDisabled} defaultValue="a" />
  <Radio {options} disabled defaultValue="mint" />
</div>
