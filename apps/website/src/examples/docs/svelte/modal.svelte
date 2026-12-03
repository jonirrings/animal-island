<script lang="ts">
  /**
   * Modal 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 modal 一个组件的形态展示。
   */
  import {
    Button,
    Modal,
  } from '@animal-island/svelte';

  let modalOpen = $state<'base' | 'game' | 'footer' | 'notype' | 'mask' | null>(null);

  const closeModal = () => {
    modalOpen = null;
  };
</script>

{#snippet modalFooter()}
  <Button onclick={closeModal}>再想想</Button>
  <Button type="primary" danger onclick={closeModal}>确认搬家</Button>
{/snippet}

<p class="docs-demo__label">基础弹窗（variant=default，默认 footer）</p>
<div class="docs-preview__row">
  <Button type="primary" onclick={() => (modalOpen = 'base')}>基础弹窗</Button>
  <Button onclick={() => (modalOpen = 'game')}>异形弹窗</Button>
</div>
<p class="docs-demo__label">自定义 footer / 关闭打字机 / 自定义遮罩</p>
<div class="docs-preview__row">
  <Button onclick={() => (modalOpen = 'footer')}>自定义 footer</Button>
  <Button onclick={() => (modalOpen = 'notype')}>关闭打字机</Button>
  <Button onclick={() => (modalOpen = 'mask')}>浅色遮罩</Button>
</div>
<Modal
  open={modalOpen === 'base'}
  variant="default"
  title="博物馆捐赠"
  onClose={closeModal}
  onOk={closeModal}
>
  是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的。
</Modal>
<Modal open={modalOpen === 'game'} variant="game" onClose={closeModal} onOk={closeModal}>
  钓到石头了！竟然连这种都能钓起来……
</Modal>
<Modal
  open={modalOpen === 'footer'}
  variant="default"
  title="确认操作"
  footer={modalFooter}
  onClose={closeModal}
>
  确定要让这位居民搬走吗？这个操作不可撤销。
</Modal>
<Modal
  open={modalOpen === 'notype'}
  variant="default"
  title="天气预报"
  typewriter={false}
  onClose={closeModal}
  onOk={closeModal}
>
  明天天气晴朗，气温 20-28°C，适合外出活动！
</Modal>
<Modal
  open={modalOpen === 'mask'}
  variant="default"
  title="浅色遮罩"
  maskStyle="background: rgba(0, 0, 0, 0.08)"
  onClose={closeModal}
  onOk={closeModal}
>
  这是一个浅色遮罩的弹窗，遮罩几乎透明。
</Modal>
