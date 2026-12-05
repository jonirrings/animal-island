/**
 * Radio 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 Radio 页逐段对齐：受控水平、垂直含
 * 禁用项、三档尺寸、3D 按键感与整组禁用。
 */
import { Radio } from '@animal-island/vue';
import { defineComponent, h, ref } from 'vue';

import { lbl } from './shared';

const seasons = [
  { label: '春天', value: 'spring' },
  { label: '夏天', value: 'summer' },
  { label: '秋天', value: 'autumn' },
  { label: '冬天', value: 'winter' },
];

const fruits = [
  { label: '苹果', value: 'apple' },
  { label: '橙子', value: 'orange' },
  { label: '桃子', value: 'peach' },
  { label: '梨子', value: 'pear', disabled: true },
  { label: '樱桃', value: 'cherry' },
];

const times = [
  { label: '早晨', value: 'morning' },
  { label: '中午', value: 'noon' },
  { label: '傍晚', value: 'evening' },
  { label: '深夜', value: 'night' },
];

export default defineComponent({
  name: 'RadioExample',
  setup() {
    const season = ref<string | number>('spring');
    const time = ref<string | number>('noon');
    const seasonLabel = () => seasons.find((option) => option.value === season.value)?.label ?? '无';
    const timeLabel = () => times.find((option) => option.value === time.value)?.label ?? '无';

    return () => [
      lbl('水平排列（受控）'),
      h(Radio, {
        options: seasons,
        value: season.value,
        onChange: (next: string | number) => {
          season.value = next;
        },
        style: { gap: '20px' },
      }),
      h('p', { class: 'docs-preview__note' }, `已选中：${seasonLabel()}`),
      lbl('垂直排列 + 含禁用选项'),
      h(Radio, { options: fruits, direction: 'vertical', defaultValue: 'apple', style: { gap: '12px' } }),
      lbl('小尺寸'),
      h(Radio, { options: times, size: 'small', defaultValue: 'morning' }),
      lbl('中尺寸（默认）'),
      h(Radio, { options: times, size: 'middle', defaultValue: 'noon' }),
      lbl('大尺寸'),
      h(Radio, { options: times, size: 'large', defaultValue: 'night' }),
      lbl('3D 按键感 — 点击体验下压反馈'),
      h(Radio, {
        options: times,
        value: time.value,
        size: 'large',
        onChange: (next: string | number) => {
          time.value = next;
        },
      }),
      h('p', { class: 'docs-preview__note' }, `已选中：${timeLabel()}`),
      lbl('全部禁用'),
      h(Radio, { options: seasons, defaultValue: 'winter', disabled: true }),
    ];
  },
});
