/**
 * Background 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 background 一个组件的形态展示。
 */

import {
  Background,
  Card,
} from '@animal-island/react';
import type { BackgroundType } from '@animal-island/react';
import { label, box } from './shared';

const BACKGROUND_TYPES: [BackgroundType, string][] = [
  ['default', '奶油色波点'],
  ['grid', '网格'],
  ['dots-dark-green', '深绿波点'],
  ['sprinkles', '彩色针糖'],
  ['sweet-corner', '甜点街角'],
  ['coffee-break', '咖啡时光'],
  ['dots-pink', '应用粉'],
  ['dots-purple', '紫色'],
  ['dots-blue', '应用蓝'],
  ['dots-yellow', '应用黄'],
  ['dots-orange', '应用橙'],
  ['dots-teal', '应用青'],
  ['dots-green', '应用绿'],
  ['dots-red', '应用红'],
  ['dots-lime-green', '青柠绿'],
  ['dots-yellow-green', '黄绿色'],
  ['dots-brown', '棕色'],
  ['dots-warm-peach-pink', '暖桃粉'],
  ['dots-gray', '浅灰波点'],
];

export default function BackgroundExample() {
  return (
    <>
      {label('全部 19 种类型（dots-* 底色对应 Card pattern-* 系列）')}
      {box(
        {
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 10,
          width: '100%',
        },
        <>
          {BACKGROUND_TYPES.map(([type, cn]) => (
            <Background
              key={type}
              type={type}
              style={{ padding: 16, borderRadius: 12, minHeight: 84, fontSize: 13 }}
            >
              <span style={{ display: 'block', fontWeight: 600 }}>{type}</span>
              <span style={{ display: 'block', fontSize: 12, opacity: 0.85 }}>{cn}</span>
            </Background>
          ))}
        </>,
      )}
      {label('承载内容（children 渲染在图案之上）')}
      <Background type="sprinkles" style={{ padding: 24, borderRadius: 12, minHeight: 100 }}>
        <span>卡片内容、表单、图表都可以放在这里</span>
      </Background>
    </>
  );
}
