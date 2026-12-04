<script lang="ts">
  /**
   * Drawer 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Drawer 页面：右 / 左 / 底部三个方向，
   * 以及关闭背景下沉的开关。抽屉关闭时仍留在 DOM 里（inert），这是退场动画的前提。
   */
  import { Button, Drawer } from '@animal-island/svelte';

  type Placement = 'left' | 'right' | 'bottom';

  let open = $state(false);
  let placement = $state<Placement>('right');
  let push = $state(true);

  function show(next: Placement, nextPush = true) {
    placement = next;
    push = nextPush;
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

<p class="docs-demo__label">三个方向：右侧（默认）/ 左侧 / 底部</p>
<div class="docs-preview__row">
  <Button type="primary" onclick={() => show('right')}>右侧抽屉</Button>
  <Button onclick={() => show('left')}>左侧抽屉</Button>
  <Button onclick={() => show('bottom')}>底部抽屉</Button>
</div>

<p class="docs-demo__label">pushBackground={false} — 关闭背景下沉景深</p>
<div class="docs-preview__row">
  <Button onclick={() => show('right', false)}>不推背景</Button>
</div>

<Drawer
  {open}
  title="岛屿档案"
  {placement}
  width={378}
  height={300}
  pushBackground={push}
  footer={drawerFooter}
  onClose={close}
>
  <p>抽屉从 {placement} 侧滑入，页面主体同时缩小，形成景深。</p>
  <p style="margin-top:8px;opacity:0.8">
    Esc、点击遮罩或右上角关闭按钮都能收起；焦点留在面板内循环。
  </p>
</Drawer>
