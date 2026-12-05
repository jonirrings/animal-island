<script lang="ts">
  /**
   * Avatar 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 avatar 一个组件的形态展示。
   */
  import { Avatar, AvatarGroup } from '@animal-island/svelte';
  import {
    StarIcon,
    ImageIcon,
    CoffeeCupIcon,
    RabbitIcon,
    OwlIcon,
    CameraIcon,
    SunIcon,
    RainbowIcon,
    CloudIcon,
    LeafIcon,
    MushroomIcon,
    StrawberryIcon,
    DonutIcon,
    IcecreamIcon,
    CoffeeIcon,
    BalloonIcon,
    RocketIcon,
    SailboatIcon,
    MusicIcon,
    HeartIcon,
  } from '@animal-island/svelte-icons';

  /** demo 同款图标头像墙：动物 / 天气 / 食物 / 物件混合。 */
  const ICON_AVATARS = [
    ImageIcon,
    CoffeeCupIcon,
    RabbitIcon,
    OwlIcon,
    CameraIcon,
    SunIcon,
    RainbowIcon,
    CloudIcon,
    StarIcon,
    LeafIcon,
    MushroomIcon,
    StrawberryIcon,
    DonutIcon,
    IcecreamIcon,
    CoffeeIcon,
    BalloonIcon,
    RocketIcon,
    SailboatIcon,
    MusicIcon,
    HeartIcon,
  ];
</script>

{#snippet avatarIcon()}<StarIcon size={22} />{/snippet}
{#snippet avatarImage()}<ImageIcon size={22} />{/snippet}

<p class="docs-demo__label">基础用法：文字 / 图标 / 图片三种形态</p>
<div class="docs-preview__row">
  <Avatar>岛</Avatar>
  <Avatar icon={avatarImage} />
  <Avatar src="/docs/scenes/sweet-corner.svg" alt="岛屿风景" />
</div>
<p class="docs-demo__label">形状：圆形 / 方形</p>
<div class="docs-preview__row">
  <Avatar shape="circle">圆</Avatar>
  <Avatar shape="circle" icon={avatarIcon} />
  <Avatar shape="square">方</Avatar>
  <Avatar shape="square" icon={avatarIcon} />
</div>
<p class="docs-demo__label">头像组：叠加展示 + 超出折叠</p>
<div class="docs-preview__row">
  <AvatarGroup>
    <Avatar>A</Avatar>
    <Avatar>B</Avatar>
    <Avatar>C</Avatar>
    <Avatar>D</Avatar>
  </AvatarGroup>
  <AvatarGroup maxCount={3}>
    <Avatar>E</Avatar>
    <Avatar>F</Avatar>
    <Avatar>G</Avatar>
    <Avatar>H</Avatar>
  </AvatarGroup>
  <AvatarGroup size="small" shape="square" gap={12}>
    <Avatar>甲</Avatar>
    <Avatar>乙</Avatar>
    <Avatar>丙</Avatar>
  </AvatarGroup>
</div>
<p class="docs-demo__label">尺寸：预设三档 + 任意数值</p>
<div class="docs-preview__row">
  <Avatar size="small">S</Avatar>
  <Avatar size="middle">M</Avatar>
  <Avatar size="large">L</Avatar>
  <Avatar size={64}>64</Avatar>
  <Avatar size={96} src="/docs/scenes/coffee-break.svg" alt="岛屿远眺" />
</div>
<p class="docs-demo__label">图片头像</p>
<div class="docs-preview__row">
  <Avatar src="/docs/scenes/sweet-corner.svg" alt="示例图片" />
  <Avatar src="/docs/scenes/coffee-break.svg" alt="示例图片" size="large" />
</div>
<p class="docs-demo__label">加载失败回退（依次尝试 icon → 文字）</p>
<div class="docs-preview__row">
  <Avatar src="/broken-avatar.png" icon={avatarIcon} />
  <Avatar src="/broken-avatar.png">岛</Avatar>
</div>
<p class="docs-demo__label">图标头像：20 个图标作为 children</p>
<div style="display:flex;flex-wrap:wrap;gap:12px;width:100%">
  {#each ICON_AVATARS as Icon, index (index)}
    <Avatar size="middle"><Icon /></Avatar>
  {/each}
</div>
