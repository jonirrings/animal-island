<script lang="ts">
  /**
   * Rate 组件的文档示例。
   *
   * 与参考站 animal-island-ui/demo 的 Rate 页逐段对齐：受控、allowClear 的
   * 默认清空与关闭、三档尺寸、count=10 与只读。
   */
  import { Rate } from '@animal-island/svelte';

  let score = $state(3);
  let clearable = $state(4);
  let countScore = $state(7);
</script>

<p class="docs-demo__label">基础用法（受控）— 点击星星评分</p>
<Rate value={score} onChange={(next) => (score = next)} size="large" aria-label="岛屿满意度" />
<p class="docs-preview__note">当前评分：{score} 星</p>

<p class="docs-demo__label">悬停预览 + 再次点击清空（allowClear 默认开启）</p>
<Rate value={clearable} onChange={(next) => (clearable = next)} size="large" />
<p class="docs-preview__note">当前评分：{clearable} 星</p>

<p class="docs-demo__label">allowClear=false — 再次点击同一颗星不清空</p>
<Rate defaultValue={3} allowClear={false} size="large" />

<p class="docs-demo__label">三种尺寸</p>
<div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start">
  <Rate defaultValue={5} size="small" />
  <Rate defaultValue={4} size="middle" />
  <Rate defaultValue={3} size="large" />
</div>

<p class="docs-demo__label">自定义星星数量（count=10）</p>
<Rate count={10} value={countScore} onChange={(next) => (countScore = next)} />
<p class="docs-preview__note">当前评分：{countScore} / 10</p>

<p class="docs-demo__label">只读 — 展示已有评分，不响应点击与悬停</p>
<div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start">
  <Rate defaultValue={5} readonly aria-label="海岛驿站评分" />
  <Rate defaultValue={3} readonly size="small" aria-label="椰子摊评分" />
  <Rate defaultValue={2} readonly size="large" aria-label="沙滩躺椅评分" />
</div>
