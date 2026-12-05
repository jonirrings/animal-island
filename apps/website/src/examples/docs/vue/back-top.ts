/**
 * BackTop 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 back-top 一个组件的形态展示。
 *
 * 文档站的正文滚动发生在 `.docs-main` 里，`window` 不会滚，所以这里用
 * 自制滚动容器演示 `target`。外层定位框负责「留住」按钮：
 * 组件默认是 `position: fixed`，要把它固定在演示框内。
 *
 * 注意按钮必须放在滚动容器**外面** —— 放里面会跟着内容一起滚走。
 */
import { BackTop } from '@animal-island/vue';
import { defineComponent, h, ref } from 'vue';

import { lbl } from './shared';

const rows = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    h(
      'div',
      { key: index, style: { height: '36px', lineHeight: '36px', fontSize: '13px' } },
      `第 ${index + 1} 行 · 继续往下滚`,
    ),
  );

const frame = {
  position: 'relative',
  overflow: 'hidden',
  background: '#fffdf7',
  border: '1.5px solid #e8e2d6',
  borderRadius: '12px',
} as const;

const scrollerStyle = {
  height: '100%',
  padding: '12px',
  overflow: 'auto',
} as const;

export default defineComponent({
  name: 'BackTopExample',
  setup() {
    const animated = ref<HTMLDivElement | null>(null);
    const instant = ref<HTMLDivElement | null>(null);

    return () => [
      lbl('长列表模拟长页面 — 滚动超过 visibilityHeight(80) 后浮出'),
      h('div', { style: { ...frame, height: '180px' } }, [
        h('div', { ref: animated, style: scrollerStyle }, rows(50)),
        h(BackTop, {
          target: () => animated.value ?? window,
          visibilityHeight: 80,
          duration: 300,
          style: { position: 'absolute', right: '8px', bottom: '8px' },
        }),
      ]),
      lbl('duration=0 直接跳转，不做动画'),
      h('div', { style: { ...frame, height: '140px' } }, [
        h('div', { ref: instant, style: scrollerStyle }, rows(14)),
        h(BackTop, {
          target: () => instant.value ?? window,
          visibilityHeight: 80,
          duration: 0,
          style: { position: 'absolute', right: '8px', bottom: '8px' },
        }),
      ]),
    ];
  },
});
