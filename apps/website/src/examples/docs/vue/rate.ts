/**
 * Rate 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 Rate 页逐段对齐：受控、allowClear 的
 * 默认清空与关闭、三档尺寸、count=10 与只读。
 */
import { Rate } from '@animal-island/vue';
import { defineComponent, h, ref } from 'vue';

import { lbl } from './shared';

export default defineComponent({
  name: 'RateExample',
  setup() {
    const score = ref(3);
    const clearable = ref(4);
    const countScore = ref(7);

    return () => [
      lbl('基础用法（受控）— 点击星星评分'),
      h(Rate, {
        value: score.value,
        size: 'large',
        'aria-label': '岛屿满意度',
        onChange: (next: number) => {
          score.value = next;
        },
      }),
      h('p', { class: 'docs-preview__note' }, `当前评分：${score.value} 星`),
      lbl('悬停预览 + 再次点击清空（allowClear 默认开启）'),
      h(Rate, {
        value: clearable.value,
        size: 'large',
        onChange: (next: number) => {
          clearable.value = next;
        },
      }),
      h('p', { class: 'docs-preview__note' }, `当前评分：${clearable.value} 星`),
      lbl('allowClear=false — 再次点击同一颗星不清空'),
      h(Rate, { defaultValue: 3, allowClear: false, size: 'large' }),
      lbl('三种尺寸'),
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'flex-start' } },
        [
          h(Rate, { defaultValue: 5, size: 'small' }),
          h(Rate, { defaultValue: 4, size: 'middle' }),
          h(Rate, { defaultValue: 3, size: 'large' }),
        ],
      ),
      lbl('自定义星星数量（count=10）'),
      h(Rate, {
        count: 10,
        value: countScore.value,
        onChange: (next: number) => {
          countScore.value = next;
        },
      }),
      h('p', { class: 'docs-preview__note' }, `当前评分：${countScore.value} / 10`),
      lbl('只读 — 展示已有评分，不响应点击与悬停'),
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'flex-start' } },
        [
          h(Rate, { defaultValue: 5, readonly: true, 'aria-label': '海岛驿站评分' }),
          h(Rate, { defaultValue: 3, readonly: true, size: 'small', 'aria-label': '椰子摊评分' }),
          h(Rate, { defaultValue: 2, readonly: true, size: 'large', 'aria-label': '沙滩躺椅评分' }),
        ],
      ),
    ];
  },
});
