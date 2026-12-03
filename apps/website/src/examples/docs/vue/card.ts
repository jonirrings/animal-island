/**
 * Card 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 card 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Card } from '@animal-island/vue';
import { lbl, grid, PALETTE, CARD_COLORS, CARD_PATTERNS } from './shared';

export default defineComponent({
  name: 'CardExample',
  setup() {
    return () => [
        lbl('type="default"（短文本 / 长文本）'),
        grid(
          { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '12px' },
          h(Card, { style: { width: '260px' } }, () => h('p', '基础卡片')),
          h(Card, { style: { width: '560px', maxWidth: '100%' } }, () =>
            h(
              'p',
              '长文本卡片示例：卡片组件适合展示一段介绍文字、列表内容或图文混排信息，内容过长时会自动换行并保持内边距一致。',
            ),
          ),
        ),
        lbl('type="dashed"'),
        grid(
          { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '12px' },
          h(Card, { type: 'dashed', style: { width: '260px' } }, () => h('p', '虚线边框卡片')),
          h(Card, { type: 'dashed', style: { width: '360px', maxWidth: '100%' } }, () =>
            h('p', '欢迎来到小岛！虚线边框适合用于轻量提示或次要信息展示。'),
          ),
        ),
        lbl('hoverable 启用 hover（默认关闭）'),
        h(Card, { hoverable: true, style: { width: '260px' } }, () => h('p', '鼠标移上来看看')),
        lbl('pattern — 风格花纹（14 种全展开）'),
        grid(
          { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', width: '100%' },
          ...CARD_PATTERNS.map((pattern) =>
            h(Card, { pattern }, () => [
              h('div', { style: { fontWeight: 700, fontSize: '14px', marginBottom: '4px' } }, pattern),
              h(
                'div',
                { style: { fontSize: '12px', opacity: 0.85 } },
                pattern === 'none' ? '无花纹' : PALETTE.find(([value]) => value === pattern)?.[1],
              ),
            ]),
          ),
        ),
        lbl('color 配色（13 色全展开）'),
        grid(
          { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', width: '100%' },
          ...CARD_COLORS.map((color) =>
            h(Card, { color, style: { padding: '16px 20px' } }, () => [
              h('div', { style: { fontWeight: 700, fontSize: '14px', marginBottom: '4px' } }, color),
              h(
                'div',
                { style: { fontSize: '12px', opacity: 0.85 } },
                PALETTE.find(([value]) => value === color)?.[1],
              ),
            ]),
          ),
        ),
      ];
  },
});
