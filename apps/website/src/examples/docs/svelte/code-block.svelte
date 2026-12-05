<script lang="ts">
  /**
   * CodeBlock 组件的文档示例。
   *
   * 与参考站 animal-island-ui/demo 的 CodeBlock 页逐段对齐：基础用法、关闭复制
   * 与自定义样式；末尾保留站点自己的 shell 识别示例。
   */
  import { CodeBlock } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">基础用法 — JSX 源码：语法着色 + 复制按钮</p>
<CodeBlock
  code={`<Card color="app-teal" hoverable>
  <Title size="small">岛屿手账</Title>
</Card>`}
/>

<p class="docs-demo__label">关闭复制功能（copyable=false）</p>
<CodeBlock code={'const answer = 42;'} copyable={false} />

<p class="docs-demo__label">自定义样式（style / class）</p>
<CodeBlock
  code={`<CodeBlock code={codeString} class="custom-code" />`}
  class="custom-code"
  style="border-radius:5px;background-color:#242c46ff"
/>

<p class="docs-demo__label">shell 源码：自动识别命令 / 子命令 / 参数</p>
<CodeBlock code={'pnpm install\npnpm run build --filter @animal-island/react'} />
