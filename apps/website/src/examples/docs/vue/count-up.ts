/**
 * CountUp 组件的文档示例。
 *
 * 重播通过渲染函数的 `reset` 实现；Vue 没有 React 的 key 换实例语义，
 * 需要整块重播的示例直接多给一个「重播」入口。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, CountUp } from '@animal-island/vue';
import { lbl, grid } from './shared';

export default defineComponent({
  name: 'CountUpExample',
  setup() {
    // 改这个值让「基础用法」那条换 key 重播（Vue 里靠 :key 触发重建）
    const run = ref(0);

    return (): VNode[] => [
      lbl('基础用法（0 → 1,280，2 秒）'),
      h('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px' } }, [
        h(Button, { size: 'small', type: 'primary', onClick: () => { run.value += 1; } }, () => '全部重播'),
      ]),
      h(CountUp, { key: run.value, end: 1_280, isCounting: true, duration: 2, thousandsSeparator: ',' }),

      lbl('size 尺寸'),
      grid(
        { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' },
        h(CountUp, { end: 860, isCounting: true, size: 'small' }),
        h(CountUp, { end: 860, isCounting: true, size: 'middle' }),
        h(CountUp, { end: 860, isCounting: true, size: 'large' }),
      ),

      lbl('variant=island / prefix / suffix'),
      h(CountUp, {
        end: 1_234.5,
        isCounting: true,
        decimalPlaces: 1,
        thousandsSeparator: ',',
        prefix: '¥',
        suffix: '元',
        variant: 'island',
        bordered: true,
      }),

      lbl('缓动曲线对比（linear / easeOutCubic / easeOutExpo）'),
      grid(
        { display: 'grid', gap: '10px' },
        h(CountUp, { end: 1_000, isCounting: true, easing: 'linear' }),
        h(CountUp, { end: 1_000, isCounting: true, easing: 'easeOutCubic' }),
        h(CountUp, { end: 1_000, isCounting: true, easing: 'easeOutExpo' }),
      ),

      lbl('celebrate：结束后弹跳 + 光环 + 星芒'),
      h(CountUp, {
        end: 9_999,
        isCounting: true,
        duration: 1.2,
        thousandsSeparator: ',',
        celebrate: { text: '新纪录！' },
        size: 'large',
      }),

      lbl('formatter 完全接管数字渲染'),
      h(CountUp, { end: 72, isCounting: true, duration: 1.5, formatter: (value: number) => `${Math.round(value)}%` }),

      lbl('作用域插槽（可拿到 value 与 reset）'),
      h(
        CountUp,
        { end: 42, isCounting: true, duration: 1.2 },
        {
          default: ({ value, reset }: { value: number; reset: (v?: number) => void }) =>
            h(Button, { size: 'small', type: 'dashed', onClick: () => reset() },
              () => `${Math.round(value)} 分 · 点我重播`),
        },
      ),
    ];
  },
});
