<script lang="ts">
  /**
   * Countdown 组件的文档示例。
   *
   * 挂载时取一次基准时间：value 若每次渲染都重算，计时器会被反复重启。
   */
  import { Button, Countdown } from '@animal-island/svelte';

  // 基准时间只在挂载与点「重新计时」时变化：value 若每次渲染都重算，
  // 计时器会被反复重启（永远读不到真实倒数）。
  let base = $state(Date.now());
  let shortDeadline = $state(Date.now() + 8_000);
  let finished = $state(false);

  function restartShort() {
    finished = false;
    shortDeadline = Date.now() + 10_000;
  }
</script>

<p class="docs-demo__label">基础用法（默认 HH:mm:ss）</p>
<div style="display:flex;gap:8px;margin-bottom:10px">
  <Button size="small" type="primary" onclick={() => (base = Date.now())}>重新计时</Button>
</div>
<Countdown value={base + 3_600_000 * 2} />

<p class="docs-demo__label">size 尺寸</p>
<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">
  <Countdown value={base + 3_725_000} size="small" />
  <Countdown value={base + 3_725_000} size="middle" />
  <Countdown value={base + 3_725_000} size="large" />
</div>

<p class="docs-demo__label">variant=island / prefix</p>
<Countdown value={base + 62_000} variant="island" prefix="限时" />

<p class="docs-demo__label">format 支持 DD 与字面量</p>
<Countdown value={base + (86_400 + 3_600 + 65) * 1_000} format="DD 天 HH:mm:ss" />

<p class="docs-demo__label">bordered 数字块带边框</p>
<Countdown value={base + 90_000} bordered />

<p class="docs-demo__label">reminder：60 秒转橙、10 秒转红</p>
<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px">
  <Countdown value={base + 45_000} reminder bordered />
  <Countdown value={base + 8_000} reminder bordered />
</div>

<p class="docs-demo__label">reminder 自定义规则（20 秒紫色）</p>
<Countdown value={base + 15_000} reminder={[{ seconds: 20, color: '#b77dee' }]} bordered />

<p class="docs-demo__label">shake：最后 10 秒抖动，3 秒转急促</p>
<Countdown value={base + 7_000} shake bordered />

<p class="docs-demo__label">onFinish 回调（归零后停表）</p>
<div style="display:flex;gap:8px;margin-bottom:10px">
  <Button size="small" onclick={restartShort}>再来 10 秒</Button>
</div>
<Countdown
  value={shortDeadline}
  prefix={finished ? '已结束' : '商店关门还有'}
  size="large"
  reminder
  shake
  bordered
  onFinish={() => (finished = true)}
/>
