/**
 * Footer 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 footer 一个组件的形态展示。
 */

import { Footer } from '@animal-island/solid';
import { label } from './shared';

export default function FooterExample() {
  return (
    <>
      {label('默认文案')}
      <Footer />
      {label('自定义文字与年份')}
      <Footer text="保留所有权利。" year={2024} />
      {label('自定义样式')}
      <Footer text="保留所有权利。" year={2024} style={{ padding: '16px', 'border-radius': '12px' }} />
    </>
  );
}
