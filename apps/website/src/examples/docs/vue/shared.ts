/**
 * 文档站示例共用的排版工具与色板。
 *
 * 每个组件的示例文件只 import 自己用到的符号；色板在这里定义一次，
 * 四框架各自持有一份等价副本，保持文件结构对称。
 */
import type { BadgeColor, CardColor, CardPattern, TagColor, TitleColor } from '@animal-island/vue';
import { h, type VNode } from 'vue';

export const lbl = (text: string): VNode => h('p', { class: 'docs-demo__label' }, text);
export const r = (...children: VNode[]): VNode => h('div', { class: 'docs-preview__row' }, children);
export const grid = (style: Record<string, string>, ...children: VNode[]): VNode =>
  h('div', { style }, children);
export const txt = (tag: string, text: string) => h(tag, text);

export const chip = (text: string): VNode =>
  h(
    'span',
    { style: { display: 'inline-block', padding: '8px 14px', background: '#f5f0e6', borderRadius: '10px' } },
    text,
  );

/** 与 Card / Tag / Badge / Title 同源的十三色板。 */
export const PALETTE: [string, string][] = [
  ['default', '默认'],
  ['app-pink', '应用粉'],
  ['purple', '紫色'],
  ['app-blue', '应用蓝'],
  ['app-yellow', '应用黄'],
  ['app-orange', '应用橙'],
  ['app-teal', '应用青'],
  ['app-green', '应用绿'],
  ['app-red', '应用红'],
  ['lime-green', '青柠绿'],
  ['yellow-green', '黄绿色'],
  ['brown', '棕色'],
  ['warm-peach-pink', '暖桃粉'],
];

/**
 * 飘带正面色（与 packages/styles/src/components/title.less 的 `--rf` 逐值一致）。
 *
 * 用在「配色变体」的说明文字上：色名本身用该色的色值写，读者能直接对上
 * prop 值与实际颜色。数值改自样式包，不在这里另行创造。
 */
export const RIBBON_COLORS: Record<string, string> = {
  default: '#27d039',
  'app-pink': '#f8a6b2',
  purple: '#b77dee',
  'app-blue': '#889df0',
  'app-yellow': '#f7cd67',
  'app-orange': '#e59266',
  'app-teal': '#82d5bb',
  'app-green': '#8ac68a',
  'app-red': '#fc736d',
  'lime-green': '#d1da49',
  'yellow-green': '#ecdf52',
  brown: '#9a835a',
  'warm-peach-pink': '#e18c6f',
};

export const TITLE_COLORS = PALETTE.map(([value]) => value as TitleColor);
export const CARD_COLORS = PALETTE.map(([value]) => value as CardColor);
export const TAG_COLORS = PALETTE.map(([value]) => value as TagColor);
export const CARD_PATTERNS = ['none', ...CARD_COLORS] as CardPattern[];
export const BADGE_COLORS: BadgeColor[] = PALETTE.filter(([value]) => value !== 'default').map(
  ([value]) => value as BadgeColor,
);
export const TAG_VARIANTS = ['soft', 'solid', 'outlined', 'dashed'] as const;
