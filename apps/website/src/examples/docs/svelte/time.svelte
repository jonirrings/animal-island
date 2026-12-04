<script lang="ts">
  /**
   * Time 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Time 页面：默认时钟卡片、game 变体、
   * 中文日期与 dayjs token 自定义格式。
   */
  import { Time } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">默认时钟卡片（每秒刷新）</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  <Time />
</div>

<p class="docs-demo__label">variant="game" — 竖排 HUD：时间 / 分割线 / 月日 + 周几</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  <Time variant="game" />
  <Time variant="game" locale="zh-cn" />
</div>

<p class="docs-demo__label">locale="zh-cn" — 内置中文星期与月日</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  <Time locale="zh-cn" />
</div>

<p class="docs-demo__label">weekdayFormat / dateFormat — 用 dayjs 核心 token 定制</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  <Time weekdayFormat="ddd" dateFormat="YYYY/MM/DD" />
  <Time locale="zh-cn" weekdayFormat="ddd" dateFormat="YYYY年M月D日" />
</div>
