<script lang="ts">
  /**
   * Radio 组件的文档示例。
   *
   * 与参考站 animal-island-ui/demo 的 Radio 页逐段对齐：受控水平、垂直含
   * 禁用项、三档尺寸、3D 按键感与整组禁用。
   */
  import { Radio } from '@animal-island/svelte';

  const seasons = [
    { label: '春天', value: 'spring' },
    { label: '夏天', value: 'summer' },
    { label: '秋天', value: 'autumn' },
    { label: '冬天', value: 'winter' },
  ];

  const fruits = [
    { label: '苹果', value: 'apple' },
    { label: '橙子', value: 'orange' },
    { label: '桃子', value: 'peach' },
    { label: '梨子', value: 'pear', disabled: true },
    { label: '樱桃', value: 'cherry' },
  ];

  const times = [
    { label: '早晨', value: 'morning' },
    { label: '中午', value: 'noon' },
    { label: '傍晚', value: 'evening' },
    { label: '深夜', value: 'night' },
  ];

  let season = $state<string | number>('spring');
  let time = $state<string | number>('noon');
  const seasonLabel = $derived(seasons.find((option) => option.value === season)?.label ?? '无');
  const timeLabel = $derived(times.find((option) => option.value === time)?.label ?? '无');
</script>

<p class="docs-demo__label">水平排列（受控）</p>
<Radio options={seasons} value={season} onChange={(next) => (season = next)} style="gap:20px" />
<p class="docs-preview__note">已选中：{seasonLabel}</p>

<p class="docs-demo__label">垂直排列 + 含禁用选项</p>
<Radio options={fruits} direction="vertical" defaultValue="apple" style="gap:12px" />

<p class="docs-demo__label">小尺寸</p>
<Radio options={times} size="small" defaultValue="morning" />

<p class="docs-demo__label">中尺寸（默认）</p>
<Radio options={times} size="middle" defaultValue="noon" />

<p class="docs-demo__label">大尺寸</p>
<Radio options={times} size="large" defaultValue="night" />

<p class="docs-demo__label">3D 按键感 — 点击体验下压反馈</p>
<Radio options={times} value={time} onChange={(next) => (time = next)} size="large" />
<p class="docs-preview__note">已选中：{timeLabel}</p>

<p class="docs-demo__label">全部禁用</p>
<Radio options={seasons} defaultValue="winter" disabled />
