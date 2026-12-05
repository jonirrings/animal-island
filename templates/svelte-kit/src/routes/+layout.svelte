<script lang="ts">
  /**
   * 样式包只有一个入口需要引：`animal.css` 含 token + 全部组件分片。
   * 组件包自身不 import 任何 CSS（PORTING-PLAN 的不可协商约束之一），
   * 装不装样式、装哪几片由使用方决定。
   */
  import '@animal-island/styles/animal.css';

  let { children } = $props();
</script>

<div class="template-shell">
  {@render children()}
</div>

<style>
  :global(body) {
    margin: 0;
    background: #f8f8f0;
  }

  .template-shell {
    max-width: 760px;
    margin: 0 auto;
    padding: 32px 20px 64px;
  }
</style>
