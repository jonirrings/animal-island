<script lang="ts">
  /**
   * Carousel 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Carousel 页面。参考站用三张插画，
   * 文档站没有随包图片资源，改用同尺寸的渐变面板 —— 轮播行为不受影响。
   */
  import { Carousel } from '@animal-island/svelte';

  let index = $state(0);
</script>

{#snippet hillside()}
  <div style="min-height:220px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;padding:24px;box-sizing:border-box;color:#2f2a24;background:linear-gradient(135deg,#d7f0e6,#a9dcc9 60%,#8ac68a)">
    <strong style="font-size:22px;font-weight:900">山坡小筑</strong>
    <span style="font-size:13px;font-weight:600;opacity:0.8">沿坡而建的小镇，屋顶连成一片暖色。</span>
  </div>
{/snippet}

{#snippet field()}
  <div style="min-height:220px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;padding:24px;box-sizing:border-box;color:#2f2a24;background:linear-gradient(135deg,#fdf0c9,#f7cd67 60%,#e59266)">
    <strong style="font-size:22px;font-weight:900">阳光田野</strong>
    <span style="font-size:13px;font-weight:600;opacity:0.8">风掠过田野，草浪一层层推向天边。</span>
  </div>
{/snippet}

{#snippet lake()}
  <div style="min-height:220px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;padding:24px;box-sizing:border-box;color:#2f2a24;background:linear-gradient(135deg,#e3ecfb,#b8cdf1 60%,#889df0)">
    <strong style="font-size:22px;font-weight:900">晨光湖面</strong>
    <span style="font-size:13px;font-weight:600;opacity:0.8">湖面倒映天光，晨雾如薄纱浮在水上。</span>
  </div>
{/snippet}

<p class="docs-demo__label">基础用法（autoplay，悬停或聚焦时暂停）</p>
<Carousel items={[hillside, field, lake]} autoplay interval={3500} style="max-width:760px" />

<p class="docs-demo__label">不循环、隐藏箭头</p>
<Carousel items={[hillside, field, lake]} loop={false} showArrows={false} style="max-width:760px" />

<p class="docs-demo__label">受控 activeIndex + onChange</p>
<Carousel
  items={[hillside, field, lake]}
  activeIndex={index}
  onChange={(next) => (index = next)}
  style="max-width:760px"
/>
<p class="docs-preview__note">当前第 {index + 1} 张，共 3 张</p>
