<script lang="ts">
  import LocaleProvider from '../../src/internal/LocaleProvider.svelte';
  import Modal from '../../src/modal/Modal.svelte';
</script>

<LocaleProvider value={{ messages: { modal: { cancel: '省取消' } } }}>
  <Modal open messages={{ cancel: 'prop 取消' }} typewriter={false}>内容</Modal>
</LocaleProvider>
