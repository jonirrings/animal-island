/**
 * Rate 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 rate 一个组件的形态展示。
 */
import { Rate } from '@animal-island/react';

import { label, row } from './shared';

export default function RateExample() {
  return (
    <>
      {label('基础用法（点击星星评分）')}
      <Rate defaultValue={3} />
      {label('size 尺寸')}
      {row(
        <>
          <Rate size="small" defaultValue={2} />
          <Rate size="middle" defaultValue={3} />
          <Rate size="large" defaultValue={4} />
        </>,
      )}
      {label('count 自定义星星数量')}
      <Rate count={10} defaultValue={6} />
      {label('只读（展示已有评分）')}
      <Rate defaultValue={4} readonly />
      {label('allowClear=false 再次点击同一颗不清空')}
      <Rate defaultValue={3} allowClear={false} />
    </>
  );
}
