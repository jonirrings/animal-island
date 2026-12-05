<script lang="ts">
  /**
   * Checkbox 组件的文档示例。
   *
   * 与参考站 animal-island-ui/demo 的 Checkbox 页逐段对齐：受控水平、
   * 垂直含禁用项、三档尺寸与整组禁用。
   */
  import { Checkbox } from '@animal-island/svelte';

  const islands = [
    { label: '薄荷岛', value: 'mint' },
    { label: '蜜桃岛', value: 'peach' },
    { label: '珊瑚岛', value: 'coral' },
    { label: '月光岛', value: 'moon' },
  ];

  const critters = [
    { label: '蝴蝶', value: 'butterfly' },
    { label: '鲈鱼', value: 'bass' },
    { label: '螃蟹', value: 'crab', disabled: true },
    { label: '毛毛虫', value: 'caterpillar' },
  ];

  let selected = $state<Array<string | number>>(['mint', 'coral']);
  const selectedLabels = $derived(
    islands
      .filter((option) => selected.includes(option.value))
      .map((option) => option.label)
      .join('、') || '无',
  );
</script>

<p class="docs-demo__label">默认水平排列（受控）</p>
<Checkbox options={islands} value={selected} onChange={(values) => (selected = values)} style="gap:20px" />
<p class="docs-preview__note">已选中：{selectedLabels}</p>

<p class="docs-demo__label">垂直排列 + 含禁用选项</p>
<Checkbox options={critters} direction="vertical" defaultValue={['butterfly']} style="gap:12px" />

<p class="docs-demo__label">小尺寸</p>
<Checkbox options={islands} size="small" defaultValue={['mint']} />

<p class="docs-demo__label">中尺寸（默认）</p>
<Checkbox options={islands} size="middle" defaultValue={['peach']} />

<p class="docs-demo__label">大尺寸</p>
<Checkbox options={islands} size="large" defaultValue={['coral']} />

<p class="docs-demo__label">全部禁用</p>
<Checkbox options={islands} defaultValue={['mint', 'coral']} disabled />
