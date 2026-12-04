/**
 * Carousel 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Carousel 页面。参考站用三张插画，
 * 文档站没有随包图片资源，改用同尺寸的渐变面板 —— 轮播行为不受影响。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Carousel } from '@animal-island/vue';
import { lbl } from './shared';

const slide = (title: string, desc: string, background: string): VNode =>
  h(
    'div',
    {
      style: {
        minHeight: '220px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        gap: '6px',
        padding: '24px',
        boxSizing: 'border-box',
        color: '#2f2a24',
        background,
      },
    },
    [
      h('strong', { style: { fontSize: '22px', fontWeight: 900 } }, title),
      h('span', { style: { fontSize: '13px', fontWeight: 600, opacity: 0.8 } }, desc),
    ],
  );

const slides: VNode[] = [
  slide('山坡小筑', '沿坡而建的小镇，屋顶连成一片暖色。', 'linear-gradient(135deg, #d7f0e6, #a9dcc9 60%, #8ac68a)'),
  slide('阳光田野', '风掠过田野，草浪一层层推向天边。', 'linear-gradient(135deg, #fdf0c9, #f7cd67 60%, #e59266)'),
  slide('晨光湖面', '湖面倒映天光，晨雾如薄纱浮在水上。', 'linear-gradient(135deg, #e3ecfb, #b8cdf1 60%, #889df0)'),
];

export default defineComponent({
  name: 'CarouselExample',
  setup() {
    const index = ref(0);

    return (): VNode[] => [
      lbl('基础用法（autoplay，悬停或聚焦时暂停）'),
      h(Carousel, { items: slides, autoplay: true, interval: 3500, style: { maxWidth: '760px' } }),

      lbl('不循环、隐藏箭头'),
      h(Carousel, {
        items: slides,
        loop: false,
        showArrows: false,
        style: { maxWidth: '760px' },
      }),

      lbl('受控 activeIndex + onChange'),
      h(Carousel, {
        items: slides,
        activeIndex: index.value,
        'onUpdate:activeIndex': (value: number) => {
          index.value = value;
        },
        style: { maxWidth: '760px' },
      }),
      h('p', { class: 'docs-preview__note' }, `当前第 ${index.value + 1} 张，共 ${slides.length} 张`),
    ];
  },
});
