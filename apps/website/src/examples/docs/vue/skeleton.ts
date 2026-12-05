/**
 * Skeleton 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Skeleton：
 * loading 切换 → 四种 variant → Button / Input / Avatar 预设 → loading=false 渲染 children。
 * 末尾保留一条 active=false，因为契约里有 active 开关而上游只在 API 表里列出。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import {
  Button,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
  Switch,
} from '@animal-island/vue';
import { lbl, r, grid } from './shared';

/** 变体卡片：与上游一样把每个 variant 放进一张浅色卡片里对照。 */
const CARD = {
  width: '240px',
  padding: '16px',
  borderRadius: '16px',
  background: '#fafaf5',
  border: '1.5px solid #e8dcc8',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
};

const CARD_TITLE = { fontSize: '13px', fontWeight: '600', color: '#9f927d' };

const SOFT = {
  padding: '12px',
  background: '#e6f9f6',
  borderRadius: '12px',
  color: '#19c8b9',
  fontWeight: '600',
};

export default defineComponent({
  name: 'SkeletonExample',
  setup() {
    const loading = ref(true);

    return (): VNode[] => [
      lbl('loading 切换'),
      r(
        h(Switch, {
          ariaLabel: '加载状态',
          checked: loading.value,
          onChange: (value: boolean) => {
            loading.value = value;
          },
        }),
        h('span', { style: { fontSize: '13px', color: '#725d42' } }, loading.value ? '加载中' : '已加载'),
      ),

      lbl('variant — text / circle / rect / paragraph 四种变体'),
      r(
        grid(
          CARD,
          h('span', { style: CARD_TITLE }, 'text'),
          h(Skeleton, { loading: loading.value, variant: 'text', width: '100%' }),
          h(Skeleton, { loading: loading.value, variant: 'text', width: '80%' }),
          h(Skeleton, { loading: loading.value, variant: 'text', width: '60%' }),
        ),
        grid(
          CARD,
          h('span', { style: CARD_TITLE }, 'circle'),
          h(Skeleton, { loading: loading.value, variant: 'circle', widthValue: 56 }),
        ),
        grid(
          CARD,
          h('span', { style: CARD_TITLE }, 'rect'),
          h(Skeleton, { loading: loading.value, variant: 'rect', widthValue: 200, heightValue: 120 }),
        ),
        grid(
          CARD,
          h('span', { style: CARD_TITLE }, 'paragraph'),
          h(Skeleton, { loading: loading.value, variant: 'paragraph', rows: 4 }),
        ),
      ),

      lbl('预设：Skeleton.Button / Skeleton.Input / Skeleton.Avatar'),
      r(
        grid(
          CARD,
          h('span', { style: CARD_TITLE }, 'Button'),
          loading.value ? h(SkeletonButton, { size: 'middle' }) : h(Button, () => '加载完成'),
        ),
        grid(
          CARD,
          h('span', { style: CARD_TITLE }, 'Input'),
          loading.value ? h(SkeletonInput, { size: 'middle' }) : h('span', '输入框已加载'),
        ),
        grid(
          CARD,
          h('span', { style: CARD_TITLE }, 'Avatar'),
          h(
            'div',
            { style: { display: 'flex', gap: '8px' } },
            loading.value
              ? [
                  h(SkeletonAvatar, { size: 'small' }),
                  h(SkeletonAvatar, { size: 'middle' }),
                  h(SkeletonAvatar, { size: 'large' }),
                ]
              : [h('span', '头像已加载')],
          ),
        ),
      ),

      lbl('loading=false 时直接渲染 children'),
      grid({ maxWidth: '320px' }, h(
        Skeleton,
        { loading: false, variant: 'text' },
        { default: () => h('div', { style: SOFT }, '内容已加载，骨架屏自动隐藏') },
      )),

      lbl('active=false 关闭流光'),
      h(Skeleton, { width: '200px', active: false }),
    ];
  },
});
