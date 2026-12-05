<script lang="ts">
  /**
   * Modal 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Modal 页面：异形弹窗、基础弹窗（含标题与
   * 自定义 footer）、关闭打字机、自定义遮罩样式。
   */
  import { Button, Modal } from '@animal-island/svelte';

  let open = $state<'base' | 'game' | 'title' | 'footer' | 'notype' | 'light' | 'dark' | null>(
    null,
  );

  const close = () => {
    open = null;
  };

  const centered = 'text-align:center;width:100%;display:flex;flex-direction:column;align-items:center;gap:8px';
</script>

{#snippet caughtStone()}
  <div style={centered}>
    <span>钓到<span style="color:#FD9303">石头</span>了！</span>
    <span>竟然连这种都能钓起来…</span>
  </div>
{/snippet}

{#snippet customFooter()}
  <Button onclick={close}>再想想</Button>
  <Button type="primary" danger onclick={close}>确认搬家</Button>
{/snippet}

<p class="docs-demo__label">异形弹窗（game）</p>
<div class="docs-preview__row">
  <Button type="primary" onclick={() => (open = 'game')}>异形 Modal</Button>
</div>

<p class="docs-demo__label">基础弹窗</p>
<div class="docs-preview__row">
  <Button type="primary" onclick={() => (open = 'base')}>基础 Modal</Button>
  <Button onclick={() => (open = 'title')}>带标题 Modal</Button>
  <Button type="dashed" onclick={() => (open = 'footer')}>自定义 Footer</Button>
</div>

<p class="docs-demo__label">关闭打字机效果</p>
<div class="docs-preview__row">
  <Button type="primary" onclick={() => (open = 'notype')}>关闭打字机效果</Button>
</div>

<p class="docs-demo__label">自定义遮罩样式</p>
<div class="docs-preview__row">
  <Button type="primary" onclick={() => (open = 'light')}>浅色遮罩</Button>
  <Button type="primary" onclick={() => (open = 'dark')}>深色遮罩</Button>
</div>

<Modal open={open === 'game'} variant="game" onClose={close} onOk={close}>
  {@render caughtStone()}
</Modal>

<Modal open={open === 'base'} variant="default" onClose={close} onOk={close}>
  {@render caughtStone()}
</Modal>

<Modal open={open === 'title'} variant="default" title="博物馆捐赠" onClose={close} onOk={close}>
  是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的！这可是博物馆的新展品哦~
</Modal>

<Modal
  open={open === 'footer'}
  variant="default"
  title="确认操作"
  footer={customFooter}
  onClose={close}
>
  确定要让这位居民搬走吗？这个操作不可撤销。
</Modal>

<Modal
  open={open === 'notype'}
  variant="default"
  title="天气预报"
  typewriter={false}
  onClose={close}
  onOk={close}
>
  明天天气晴朗，气温 20-28°C，适合外出活动！
</Modal>

<Modal
  open={open === 'light'}
  variant="default"
  title="浅色遮罩"
  maskStyle="background: rgba(0, 0, 0, 0.08)"
  onClose={close}
  onOk={close}
>
  这是一个浅色遮罩的弹窗，遮罩几乎透明。
</Modal>

<Modal
  open={open === 'dark'}
  variant="default"
  title="深色遮罩"
  maskStyle="background: rgba(0, 0, 0, 0.75)"
  onClose={close}
  onOk={close}
>
  这是一个深色遮罩的弹窗，背景更暗、聚焦感更强。
</Modal>
