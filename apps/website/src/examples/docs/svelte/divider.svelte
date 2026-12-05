<script lang="ts">
  /**
   * Divider 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Divider 页面：五个 type、icon 相连分割线，
   * 以及独立的 ocean-wave（双层薄荷海浪 + 可暂停 + 静态对照）。
   */
  import { Button, Divider } from '@animal-island/svelte';
  import {
    BeeIcon,
    FishIcon,
    FlowerIcon,
    RainbowIcon,
    StarIcon,
  } from '@animal-island/svelte-icons';

  let animated = $state(true);
</script>

{#snippet iconBee()}<BeeIcon size={24} />{/snippet}
{#snippet iconFish()}<FishIcon size={24} />{/snippet}
{#snippet iconFlower()}<FlowerIcon size={24} />{/snippet}
{#snippet iconRainbow()}<RainbowIcon size={24} />{/snippet}
{#snippet iconStar()}<StarIcon size={24} />{/snippet}

<p class="docs-demo__label">dashed-brown（虚线棕色，默认）</p>
<Divider type="dashed-brown" />

<p class="docs-demo__label">thin（1px 细线）</p>
<Divider type="thin" />

<p class="docs-demo__label">hairline（1px 细密虚线）</p>
<Divider type="hairline" />

<p class="docs-demo__label">wave-yellow（黄色波浪线）</p>
<Divider type="wave-yellow" />

<p class="docs-demo__label">squiggle（主题青色波浪线）</p>
<Divider type="squiggle" />

<p class="docs-demo__label">icon（单图标相连分割线）</p>
<div style="margin-bottom:16px"><Divider icon={iconBee} /></div>
<div style="margin-bottom:16px"><Divider icon={iconFish} /></div>
<div style="margin-bottom:16px"><Divider icon={iconFlower} /></div>
<div style="margin-bottom:16px"><Divider icon={iconRainbow} /></div>
<div style="margin-bottom:16px"><Divider icon={iconStar} /></div>

<p class="docs-demo__label">ocean-wave（双层薄荷海浪，可暂停）</p>
<Divider type="ocean-wave" {animated} />
<div class="docs-preview__row">
  <Button size="small" onclick={() => (animated = !animated)}>
    {animated ? '暂停海浪' : '播放海浪'}
  </Button>
</div>

<p class="docs-demo__label">{"静态海浪对照（animated={false}）"}</p>
<Divider type="ocean-wave" animated={false} />
