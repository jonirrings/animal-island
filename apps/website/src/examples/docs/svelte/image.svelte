<script lang="ts">
  /**
   * Image 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Image 页面：点击预览、三种相框、底色与加载失败。
   * 插画用文档站自己的 `/img/example.svg`，不依赖包内图片资源。
   */
  import { Button, Image } from '@animal-island/svelte';

  const colors = ['app-teal', 'app-blue', 'app-yellow'] as const;

  // 失败占位要在组件挂载之后才可靠：SSR 阶段的 img 在 hydrate 前就已 404，
  // load / error 事件早于水合完成，框架不会补发。所以这里用按钮在挂载后换地址。
  let src = $state('/img/example.svg');

  const toggle = () => {
    src = src === '/img/missing.svg' ? '/img/example.svg' : '/img/missing.svg';
  };
</script>

<p class="docs-demo__label">点击预览（preview 默认开启，ESC / 遮罩 / 关闭按钮均可关闭）</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  <Image src="/img/example.svg" alt="点击预览大图" width={330} height={200} lazy />
</div>

<p class="docs-demo__label">相框类型 — default 大圆角 / bordered 小圆角 / stamp 邮票齿孔</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  <Image src="/img/example.svg" alt="默认相框" width={330} height={200} preview={false} />
  <Image
    src="/img/example.svg"
    alt="边框相框"
    width={330}
    height={200}
    variant="bordered"
    preview={false}
  />
  <Image
    src="/img/example.svg"
    alt="邮票相框"
    width={210}
    height={154}
    variant="stamp"
    stampYear="2026"
    preview={false}
  />
</div>

<p class="docs-demo__label">color 底色（仅 bordered 相框生效）</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  {#each colors as color (color)}
    <Image
      src="/img/example.svg"
      alt={`${color} 底色`}
      width={220}
      height={140}
      {color}
      variant="bordered"
      preview={false}
    />
  {/each}
</div>

<p class="docs-demo__label">加载失败占位（点按钮把地址换成不存在的文件）</p>
<div class="docs-preview__row">
  <Button size="small" onclick={toggle}>
    {src === '/img/missing.svg' ? '换回正常图片' : '触发加载失败'}
  </Button>
</div>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">
  <Image {src} alt="加载失败演示" width={210} height={210} preview={false} />
</div>
