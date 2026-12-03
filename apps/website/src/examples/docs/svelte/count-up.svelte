<script lang="ts">
  /**
   * CountUp 组件的文档示例。
   *
   * 重播通过 `{#key}` 换实例实现，与 React 侧换 key 等价。
   */
  import { Button, CountUp } from '@animal-island/svelte';

  let run = $state(0);
</script>

<p class="docs-demo__label">基础用法（0 → 1,280，2 秒）</p>
<div style="display:flex;gap:8px;margin-bottom:10px">
  <Button size="small" type="primary" onclick={() => (run += 1)}>全部重播</Button>
</div>
{#key run}
  <CountUp end={1_280} isCounting duration={2} thousandsSeparator="," />
{/key}

<p class="docs-demo__label">size 尺寸</p>
<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">
  <CountUp end={860} isCounting size="small" />
  <CountUp end={860} isCounting size="middle" />
  <CountUp end={860} isCounting size="large" />
</div>

<p class="docs-demo__label">variant=island / prefix / suffix</p>
<CountUp
  end={1_234.5}
  isCounting
  decimalPlaces={1}
  thousandsSeparator=","
  prefix="¥"
  suffix="元"
  variant="island"
  bordered
/>

<p class="docs-demo__label">缓动曲线对比（linear / easeOutCubic / easeOutExpo）</p>
<div style="display:grid;gap:10px">
  <CountUp end={1_000} isCounting easing="linear" />
  <CountUp end={1_000} isCounting easing="easeOutCubic" />
  <CountUp end={1_000} isCounting easing="easeOutExpo" />
</div>

<p class="docs-demo__label">celebrate：结束后弹跳 + 光环 + 星芒</p>
<CountUp
  end={9_999}
  isCounting
  duration={1.2}
  thousandsSeparator=","
  celebrate={{ text: '新纪录！' }}
  size="large"
/>

<p class="docs-demo__label">formatter 完全接管数字渲染</p>
<CountUp end={72} isCounting duration={1.5} formatter={(value) => `${Math.round(value)}%`} />

<p class="docs-demo__label">带参数的 snippet（可拿到 value 与 reset）</p>
{#snippet score({ value, reset })}
  <Button size="small" type="dashed" onclick={() => reset()}>{Math.round(value)} 分 · 点我重播</Button>
{/snippet}
<CountUp end={42} isCounting duration={1.2} children={score} />
