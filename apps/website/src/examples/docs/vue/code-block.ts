/**
 * CodeBlock 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 CodeBlock 页逐段对齐：基础用法、关闭复制
 * 与自定义样式；末尾保留站点自己的 shell 识别示例。
 */
import { CodeBlock } from '@animal-island/vue';
import { defineComponent, h } from 'vue';

import { lbl } from './shared';

const customStyle = { borderRadius: '5px', backgroundColor: '#242c46ff' } as const;

export default defineComponent({
  name: 'CodeBlockExample',
  setup() {
    return () => [
      lbl('基础用法 — JSX 源码：语法着色 + 复制按钮'),
      h(CodeBlock, {
        code: `<Card color="app-teal" hoverable>
  <Title size="small">岛屿手账</Title>
</Card>`,
      }),
      lbl('关闭复制功能（copyable=false）'),
      h(CodeBlock, { code: 'const answer = 42;', copyable: false }),
      lbl('自定义样式（style / class）'),
      h(CodeBlock, {
        code: `<CodeBlock code={codeString} class="custom-code" />`,
        class: 'custom-code',
        style: customStyle,
      }),
      lbl('shell 源码：自动识别命令 / 子命令 / 参数'),
      h(CodeBlock, { code: 'pnpm install\npnpm run build --filter @animal-island/react' }),
    ];
  },
});
