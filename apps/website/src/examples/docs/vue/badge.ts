/**
 * Badge 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 badge 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import {
  Avatar,
  Badge,
} from '@animal-island/vue';
import {
  BellIcon,
  GiftIcon,
} from '@animal-island/vue-icons';
import { lbl, r, grid, chip, BADGE_COLORS, PALETTE } from './shared';

export default defineComponent({
  name: 'BadgeExample',
  setup() {
    return () => [
        lbl('基本：包裹图标 / 头像'),
        r(
          h(Badge, { count: 5 }, { default: () => h(Avatar, { shape: 'square', size: 'large' }, () => h(BellIcon, { size: 24 })) }),
          h(Badge, { count: 12 }, { default: () => h(Avatar, { shape: 'square', size: 'large' }, () => '狸') }),
          h(
            Badge,
            { count: h(GiftIcon, { size: 12 }), color: 'purple' },
            { default: () => h(Avatar, { shape: 'square', size: 'large' }, () => '礼') },
          ),
        ),
        lbl('count=0 默认隐藏，showZero 强制展示'),
        r(
          h(Badge, { count: 0 }, { default: () => chip('默认隐藏') }),
          h(Badge, { count: 0, showZero: true }, { default: () => chip('showZero') }),
        ),
        lbl('独立使用：不包裹任何元素'),
        r(
          h(Badge, { count: 11 }),
          h(Badge, { count: 25, color: 'app-teal' }),
          h(Badge, { count: '新', color: 'app-orange' }),
          h(Badge, { count: 0, showZero: true, color: 'brown' }),
        ),
        lbl('封顶数字：超过 overflowCount（默认 99）显示为「99+」'),
        r(
          h(Badge, { count: 99 }, { default: () => chip('99') }),
          h(Badge, { count: 100 }, { default: () => chip('100 → 99+') }),
          h(Badge, { count: 100, overflowCount: 10 }, { default: () => chip('10 封顶') }),
          h(Badge, { count: 1000, overflowCount: 999 }, { default: () => chip('999 封顶') }),
        ),
        lbl('小红点（无具体数字）'),
        r(
          h(Badge, { dot: true }, { default: () => chip('通知') }),
          h(Badge, { dot: true, color: 'app-green' }, { default: () => h(BellIcon, { size: 26 }) }),
          h(Badge, { dot: true, color: 'app-teal' }, { default: () => chip('一段文字') }),
        ),
        lbl('size 尺寸（medium / small）'),
        r(
          h(Badge, { count: 5, size: 'medium' }, { default: () => chip('M') }),
          h(Badge, { count: 5, size: 'small' }, { default: () => chip('S') }),
          h(Badge, { count: 5, size: 'small', color: 'app-blue' }),
        ),
        lbl('color 多彩徽标（12 色全展开）'),
        grid(
          { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '12px', width: '100%' },
          ...BADGE_COLORS.map((color) =>
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' } }, [
              h(Badge, { count: 12, color }),
              h('span', color),
            ]),
          ),
        ),
      ];
  },
});
