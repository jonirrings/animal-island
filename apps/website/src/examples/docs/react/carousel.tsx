/**
 * Carousel 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Carousel 页面。参考站用三张插画，
 * 文档站没有随包图片资源，改用同尺寸的渐变面板 —— 轮播行为不受影响。
 */

import { Carousel } from '@animal-island/react';
import { useState, type CSSProperties } from 'react';
import { label } from './shared';

const slideStyle = (background: string): CSSProperties => ({
  minHeight: 220,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-end',
  gap: 6,
  padding: 24,
  boxSizing: 'border-box',
  color: '#2f2a24',
  background,
});

const TITLE = { fontSize: 22, fontWeight: 900 } as const;
const DESC = { fontSize: 13, fontWeight: 600, opacity: 0.8 } as const;

const slides = [
  {
    title: '山坡小筑',
    desc: '沿坡而建的小镇，屋顶连成一片暖色。',
    background: 'linear-gradient(135deg, #d7f0e6, #a9dcc9 60%, #8ac68a)',
  },
  {
    title: '阳光田野',
    desc: '风掠过田野，草浪一层层推向天边。',
    background: 'linear-gradient(135deg, #fdf0c9, #f7cd67 60%, #e59266)',
  },
  {
    title: '晨光湖面',
    desc: '湖面倒映天光，晨雾如薄纱浮在水上。',
    background: 'linear-gradient(135deg, #e3ecfb, #b8cdf1 60%, #889df0)',
  },
].map((slide) => (
  <div style={slideStyle(slide.background)}>
    <strong style={TITLE}>{slide.title}</strong>
    <span style={DESC}>{slide.desc}</span>
  </div>
));

export default function CarouselExample() {
  const [index, setIndex] = useState(0);

  return (
    <>
      {label('基础用法（autoplay，悬停或聚焦时暂停）')}
      <Carousel items={slides} autoplay interval={3500} style={{ maxWidth: 760 }} />

      {label('不循环、隐藏箭头')}
      <Carousel
        items={slides}
        loop={false}
        showArrows={false}
        style={{ maxWidth: 760 }}
      />

      {label('受控 activeIndex + onChange')}
      <Carousel
        items={slides}
        activeIndex={index}
        onChange={setIndex}
        style={{ maxWidth: 760 }}
      />
      <p className="docs-preview__note">当前第 {index + 1} 张，共 {slides.length} 张</p>
    </>
  );
}
