/**
 * Collapse 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 collapse 一个组件的形态展示。
 */

import { Collapse } from '@animal-island/solid';
import { label } from './shared';

export default function CollapseExample() {
  return (
    <>
      {label('基础用法')}
      <Collapse question="什么是 Animal Island？" answer="一套手绘风格的四框架组件库。" />
      {label('defaultExpanded')}
      <Collapse question="默认展开" answer="这条默认是展开的。" defaultExpanded />
      {label('disabled')}
      <Collapse question="禁用" answer="禁用时点击不切换。" disabled />
    </>
  );
}
