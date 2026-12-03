/**
 * Scrollbar 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 scrollbar 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Scrollbar } from '@animal-island/vue';
import { lbl, grid, txt } from './shared';

export default defineComponent({
  name: 'ScrollbarExample',
  setup() {
    return () => [
        lbl('vertical（默认）'),
        h(
          Scrollbar,
          { height: '110px', width: '240px', showTrack: true },
          {
            default: () =>
              grid(
                { padding: '12px', fontSize: '13px', lineHeight: '2' },
                ...Array.from({ length: 10 }, (_, i) => txt('div', `第 ${i + 1} 行内容`)),
              ),
          },
        ),
        lbl('horizontal'),
        h(
          Scrollbar,
          { direction: 'horizontal', width: '240px', height: '70px', showTrack: true },
          {
            default: () =>
              h(
                'div',
                { style: { width: '720px', padding: '12px', fontSize: '13px', whiteSpace: 'nowrap' } },
                '横向滚动的内容，总宽度远超容器，所以会出现横向滑块。',
              ),
          },
        ),
        lbl('与原生滚动条对比'),
        grid(
          { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px', width: '100%', maxWidth: '520px' },
          h(
            'div',
            {
              style: {
                height: '90px',
                overflow: 'auto',
                scrollbarWidth: 'thin',
                padding: '8px',
                fontSize: '13px',
                background: '#fffdf7',
                borderRadius: '10px',
              },
            },
            Array.from({ length: 6 }, (_, i) => txt('div', `原生第 ${i + 1} 行`)),
          ),
          h(
            Scrollbar,
            { height: '90px', showTrack: true },
            {
              default: () =>
                grid(
                  { padding: '8px', fontSize: '13px' },
                  ...Array.from({ length: 6 }, (_, i) => txt('div', `组件第 ${i + 1} 行`)),
                ),
            },
          ),
        ),
        lbl('showTrack + thumbColor（跟随主题变量）'),
        h(
          Scrollbar,
          { height: '80px', width: '240px', showTrack: true, thumbColor: 'var(--animal-primary-color, #19c8b9)' },
          {
            default: () =>
              grid(
                { padding: '12px', fontSize: '13px' },
                ...Array.from({ length: 8 }, (_, i) => txt('div', `第 ${i + 1} 行`)),
              ),
          },
        ),
        lbl('thumbSize=0（隐藏滚动条，仍可滚动）'),
        h(
          Scrollbar,
          { height: '80px', width: '240px', thumbSize: 0 },
          {
            default: () =>
              grid(
                { padding: '12px', fontSize: '13px' },
                ...Array.from({ length: 8 }, (_, i) => txt('div', `第 ${i + 1} 行`)),
              ),
          },
        ),
      ];
  },
});
