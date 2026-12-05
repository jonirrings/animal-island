<script lang="ts">
  /**
   * Drawer 组件的文档示例。
   *
   * 段落顺序对齐参考站 animal-island-ui/demo/components/Drawer：
   * 四个方向（右 / 左 / 顶 / 底）→ 关闭景深（pushBackground=false）。
   * 参考站没单独开「自定义宽高」小节，这里补一条，把契约的 width / height 也演示出来。
   *
   * 抽屉关闭时仍留在 DOM 里（inert），这是退场动画的前提；Esc、点击遮罩、右上角
   * 关闭按钮与 footer 里的按钮都走 onClose。
   */
  import { Button, Drawer } from '@animal-island/svelte';

  type Placement = 'left' | 'right' | 'top' | 'bottom';

  let open = $state(false);
  let placement = $state<Placement>('right');
  let push = $state(true);
  let width = $state(378);
  let height = $state(300);

  function show(next: Placement, options: { push?: boolean; width?: number; height?: number } = {}) {
    placement = next;
    push = options.push ?? true;
    width = options.width ?? 378;
    height = options.height ?? 300;
    open = true;
  }

  const close = () => {
    open = false;
  };
</script>

{#snippet drawerFooter()}
  <Button onclick={close}>再想想</Button>
  <Button type="primary" onclick={close}>知道了</Button>
{/snippet}

<p class="docs-demo__label">四个方向：右侧（默认）/ 左侧 / 顶部 / 底部</p>
<div class="docs-preview__row">
  <Button type="primary" onclick={() => show('right')}>右侧抽屉</Button>
  <Button type="primary" onclick={() => show('left')}>左侧抽屉</Button>
  <Button type="primary" onclick={() => show('top')}>顶部抽屉</Button>
  <Button type="primary" onclick={() => show('bottom')}>底部抽屉</Button>
</div>

<p class="docs-demo__label">关闭景深（pushBackground=&#123;false&#125;）</p>
<div class="docs-preview__row">
  <Button onclick={() => show('right', { push: false })}>关闭景深</Button>
</div>

<p class="docs-demo__label">自定义宽高（width / height）</p>
<div class="docs-preview__row">
  <Button onclick={() => show('right', { width: 520 })}>宽抽屉 width=520</Button>
  <Button onclick={() => show('bottom', { height: 420 })}>高抽屉 height=420</Button>
</div>

<Drawer
  {open}
  title="岛屿档案"
  {placement}
  width={width}
  height={height}
  pushBackground={push}
  footer={drawerFooter}
  onClose={close}
>
  <p>抽屉从 {placement} 侧滑入，页面主体同时缩小，形成景深。</p>
  <p style="margin-top:8px;opacity:0.8">
    Esc、点击遮罩或右上角关闭按钮都能收起；焦点留在面板内循环。
  </p>
</Drawer>
