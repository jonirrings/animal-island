/**
 * Card 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 card 一个组件的形态展示。
 */

import { Card } from '@animal-island/react';
import { label, box, PALETTE, CARD_COLORS, CARD_PATTERNS } from './shared';

export default function CardExample() {
  return (
    <>
      {label('type="default"（短文本 / 长文本）')}
      {box(
        { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 12 },
        <>
          <Card style={{ width: 260 }}>
            <p>基础卡片</p>
          </Card>
          <Card style={{ width: 560, maxWidth: '100%' }}>
            <p>
              长文本卡片示例：卡片组件适合展示一段介绍文字、列表内容或图文混排信息，内容过长时会自动换行并保持内边距一致。
            </p>
          </Card>
        </>,
      )}
      {label('type="dashed"')}
      {box(
        { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 12 },
        <>
          <Card type="dashed" style={{ width: 260 }}>
            <p>虚线边框卡片</p>
          </Card>
          <Card type="dashed" style={{ width: 360, maxWidth: '100%' }}>
            <p>欢迎来到小岛！虚线边框适合用于轻量提示或次要信息展示。</p>
          </Card>
        </>,
      )}
      {label('hoverable 启用 hover（默认关闭）')}
      <Card hoverable style={{ width: 260 }}>
        <p>鼠标移上来看看</p>
      </Card>
      {label('pattern — 风格花纹（14 种全展开）')}
      {box(
        { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, width: '100%' },
        <>
          {CARD_PATTERNS.map((pattern) => (
            <Card key={pattern} pattern={pattern}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{pattern}</div>
              <div style={{ fontSize: 12, opacity: 0.85 }}>
                {pattern === 'none' ? '无花纹' : PALETTE.find(([value]) => value === pattern)?.[1]}
              </div>
            </Card>
          ))}
        </>,
      )}
      {label('color 配色（13 色全展开）')}
      {box(
        { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, width: '100%' },
        <>
          {CARD_COLORS.map((color) => (
            <Card key={color} color={color} style={{ padding: '16px 20px' }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{color}</div>
              <div style={{ fontSize: 12, opacity: 0.85 }}>
                {PALETTE.find(([value]) => value === color)?.[1]}
              </div>
            </Card>
          ))}
        </>,
      )}
    </>
  );
}
