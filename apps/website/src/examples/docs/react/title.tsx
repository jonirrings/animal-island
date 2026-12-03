/**
 * Title 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 title 一个组件的形态展示。
 */

import { Title } from '@animal-island/react';
import type { TitleColor } from '@animal-island/react';
import { label, row, box, PALETTE } from './shared';

export default function TitleExample() {
  return (
    <>
      {label('全部类型（三种 variant）')}
      {row(
        <>
          <Title variant="ribbon">飘带类型</Title>
          <Title variant="layer">双层纸</Title>
          <Title variant="tab">折角便签</Title>
        </>,
      )}
      {label('配色变体（13 色全展开）')}
      {box(
        { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 16, width: '100%' },
        <>
          {PALETTE.map(([color, cn]) => (
            <Title key={color} color={color as TitleColor} size="small">
              {cn}
            </Title>
          ))}
        </>,
      )}
      {label('size 尺寸')}
      {row(
        <>
          <Title size="small">Small</Title>
          <Title size="middle">Middle</Title>
          <Title size="large">Large</Title>
        </>,
      )}
      {label('支持英文文案')}
      <Title>LET&apos;S PLAY!</Title>
      {label('飘带 Ribbon')}
      <Title variant="ribbon">飘带类型</Title>
      {label('双层纸 Layer')}
      {row(
        <>
          <Title variant="layer" color="app-yellow">蜂蜜阳光</Title>
          <Title variant="layer" color="app-blue">海风信箱</Title>
        </>,
      )}
      {label('折角便签 Tab')}
      {row(
        <>
          <Title variant="tab" color="lime-green">青柠苏打</Title>
          <Title variant="tab" color="brown">热可可</Title>
        </>,
      )}
    </>
  );
}
