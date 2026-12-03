/**
 * CodeBlock 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 code-block 一个组件的形态展示。
 */
import { CodeBlock } from '@animal-island/react';

import { label } from './shared';

export default function CodeBlockExample() {
  return (
    <>
      {label('JSX 源码：语法着色 + 复制按钮')}
      <CodeBlock
        code={`<Card color="app-teal" hoverable>
  <Title size="small">岛屿手账</Title>
</Card>`}
      />
      {label('shell 源码：自动识别命令 / 子命令 / 参数')}
      <CodeBlock code={'pnpm install\npnpm run build --filter @animal-island/react'} />
      {label('copyable=false 关闭复制按钮')}
      <CodeBlock code={'const answer = 42;'} copyable={false} />
    </>
  );
}
