/**
 * Carousel 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Carousel 页面。参考站用三张插画，
 * 文档站没有随包图片资源，改用同尺寸的渐变面板 —— 轮播行为不受影响。
 */

import { Carousel } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const slide = (title: string, desc: string, background: string): JSX.Element => (
  <div
    style={{
      'min-height': '220px',
      display: 'flex',
      'flex-direction': 'column',
      'justify-content': 'flex-end',
      gap: '6px',
      padding: '24px',
      'box-sizing': 'border-box',
      color: '#2f2a24',
      background,
    }}
  >
    <strong style={{ 'font-size': '22px', 'font-weight': 900 }}>{title}</strong>
    <span style={{ 'font-size': '13px', 'font-weight': 600, opacity: 0.8 }}>{desc}</span>
  </div>
);

const slides: JSX.Element[] = [
  slide('山坡小筑', '沿坡而建的小镇，屋顶连成一片暖色。', 'linear-gradient(135deg, #d7f0e6, #a9dcc9 60%, #8ac68a)'),
  slide('阳光田野', '风掠过田野，草浪一层层推向天边。', 'linear-gradient(135deg, #fdf0c9, #f7cd67 60%, #e59266)'),
  slide('晨光湖面', '湖面倒映天光，晨雾如薄纱浮在水上。', 'linear-gradient(135deg, #e3ecfb, #b8cdf1 60%, #889df0)'),
];

export default function CarouselExample(): JSX.Element {
  const [index, setIndex] = createSignal(0);

  return (
    <>
      {label('基础用法（autoplay，悬停或聚焦时暂停）')}
      <Carousel items={slides} autoplay interval={3500} style={{ 'max-width': '760px' }} />

      {label('不循环、隐藏箭头')}
      <Carousel
        items={slides}
        loop={false}
        showArrows={false}
        style={{ 'max-width': '760px' }}
      />

      {label('受控 activeIndex + onChange')}
      <Carousel
        items={slides}
        activeIndex={index()}
        onChange={setIndex}
        style={{ 'max-width': '760px' }}
      />
      <p class="docs-preview__note">
        当前第 {index() + 1} 张，共 {slides.length} 张
      </p>
    </>
  );
}
