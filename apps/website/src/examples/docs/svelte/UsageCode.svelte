<script lang="ts">
  /**
   * 「使用示例」区块的渲染壳。
   *
   * 直接复用库里的 CodeBlock 组件（L1），文档站不再手写深色代码块：
   * 语法着色、复制按钮、复制态文案都由组件负责，站点只负责传入源码。
   */
  import { CodeBlock } from '@animal-island/svelte';

  let { code }: { code: string } = $props();
</script>

<CodeBlock {code} />
