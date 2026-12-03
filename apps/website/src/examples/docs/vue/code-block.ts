/**
 * CodeBlock 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 code-block 一个组件的形态展示。
 */
import { CodeBlock } from '@animal-island/vue';
import { defineComponent, h } from 'vue';

import { lbl } from './shared';

export default defineComponent({
  name: 'CodeBlockExample',
  setup() {
    return () => [
      lbl('JSX 源码：语法着色 + 复制按钮'),
      h(CodeBlock, {
        code: `<Card color="app-teal" hoverable>
  <Title size="small">岛屿手账</Title>
</Card>`,
      }),
      lbl('shell 源码：自动识别命令 / 子命令 / 参数'),
      h(CodeBlock, { code: 'pnpm install\npnpm run build --filter @animal-island/react' }),
      lbl('copyable=false 关闭复制按钮'),
      h(CodeBlock, { code: 'const answer = 42;', copyable: false }),
    ];
  },
});
