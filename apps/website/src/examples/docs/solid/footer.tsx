/**
 * Footer 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Footer：
 * 默认 → 自定义文案 → 自定义年份 / 样式。
 */
import { Footer } from '@animal-island/solid';
import { label } from './shared';

export default function FooterExample() {
  return (
    <>
      {label('默认（© 当前年份 All Rights Reserved.）')}
      <Footer />
      {label('自定义文案')}
      <Footer text="Pocket Projects Inc." />
      {label('自定义年份 / 样式')}
      <Footer text="Acme Ltd." year={2020} style={{ background: '#f7f3ea', 'border-radius': '8px' }} />
    </>
  );
}
