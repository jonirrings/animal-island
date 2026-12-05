/**
 * Tag 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Tag 页面：风格变体、尺寸、四种 variant 的
 * 13 色配色、可关闭与可点击。色板用网格排布，避免 13 × 4 条标签竖着拉长页面。
 */

import { defineComponent, ref, h, type VNode } from 'vue';
import { Tag } from '@animal-island/vue';
import { FlameIcon } from '@animal-island/vue-icons';
import type { TagColor } from '@animal-island/vue';
import { lbl, r, grid, TAG_COLORS, TAG_VARIANTS } from './shared';

/** 13 色一条的长列表：用自适应网格排，一屏能看到全部色名。 */
const colorGrid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
  gap: '8px',
  width: '100%',
};

export default defineComponent({
  name: 'TagExample',
  setup() {
    const tagItems = ref([
      { name: 'Apple', color: 'app-pink' as TagColor },
      { name: 'Banana', color: 'app-yellow' as TagColor },
      { name: 'Grape', color: 'purple' as TagColor },
      { name: 'Blueberry', color: 'app-blue' as TagColor },
      { name: 'Mint', color: 'app-teal' as TagColor },
      { name: 'Lime', color: 'lime-green' as TagColor },
      { name: 'Orange', color: 'app-orange' as TagColor },
    ]);

    return (): VNode[] => [
        lbl('variant 风格变体（含带图标标签）'),
        r(
          h(Tag, { variant: 'solid' }, () => 'solid'),
          h(Tag, { variant: 'outlined', color: 'app-blue' }, () => 'outlined'),
          h(Tag, { variant: 'soft', color: 'app-green' }, () => 'soft'),
          h(Tag, { variant: 'dashed', color: 'app-orange' }, () => 'dashed'),
          h(Tag, { variant: 'soft', color: 'app-red' }, () => [
            h(FlameIcon, { size: 18, style: { verticalAlign: 'middle' } }),
            ' hot',
          ]),
        ),
        lbl('size 尺寸'),
        r(
          h(Tag, { size: 'small', color: 'app-blue' }, () => 'small'),
          h(Tag, { size: 'medium', color: 'app-blue' }, () => 'medium'),
          h(Tag, { size: 'large', color: 'app-blue' }, () => 'large'),
        ),
        ...TAG_VARIANTS.flatMap((variant) => [
          lbl(`color 颜色（${variant}${variant === 'soft' ? ' · 同色系' : ''}）`),
          grid(
            colorGrid,
            ...TAG_COLORS.map((color) => h(Tag, { variant, color }, () => color)),
          ),
        ]),
        lbl('closable 可关闭（点击 × 移除）'),
        grid(
          { display: 'flex', flexWrap: 'wrap', gap: '8px', width: '100%' },
          ...tagItems.value.map((item) =>
            h(
              Tag,
              {
                color: item.color,
                closable: true,
                onClose: () => {
                  tagItems.value = tagItems.value.filter((entry) => entry.name !== item.name);
                },
              },
              () => item.name,
            ),
          ),
          ...(tagItems.value.length === 0
            ? [h('span', { style: { fontSize: '12px', color: '#a0936e' } }, '所有标签都已关闭')]
            : []),
        ),
        lbl('onClick 可点击（hover + 键盘 Enter / Space 触发）'),
        r(
          h(Tag, { color: 'app-blue', onClick: () => {} }, () => '可点击'),
          h(Tag, { variant: 'outlined', color: 'app-green', onClick: () => {} }, () => 'outlined 可点击'),
          h(Tag, { color: 'brown', onClick: () => {}, disabled: true }, () => 'disabled'),
        ),
      ];
  },
});
