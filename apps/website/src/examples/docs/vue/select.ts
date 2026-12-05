/**
 * Select 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Select 页面：variant 弹出方式、默认状态、
 * 自定义占位文本、禁用、allowClear 与 showSearch（含 notFoundContent）。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Select } from '@animal-island/vue';
import { lbl, r } from './shared';

const fishOptions = [
  { key: 'fish1', label: '鲈鱼' },
  { key: 'fish2', label: '鲷鱼' },
  { key: 'fish3', label: '草鱼' },
  { key: 'fish4', label: '龙睛鱼' },
  { key: 'fish5', label: '神仙鱼' },
];

const flowerOptions = [
  { key: 'flower1', label: '樱花' },
  { key: 'flower2', label: '玫瑰' },
  { key: 'flower3', label: '向日葵' },
  { key: 'flower4', label: '薰衣草' },
  { key: 'flower5', label: '郁金香' },
];

const fruitOptions = [
  { key: 'fruit1', label: '草莓' },
  { key: 'fruit2', label: '蓝莓' },
  { key: 'fruit3', label: '桃子' },
  { key: 'fruit4', label: '樱桃' },
  { key: 'fruit5', label: '猕猴桃' },
];

const fieldStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
  maxWidth: '280px',
} as const;

export default defineComponent({
  name: 'SelectExample',
  setup() {
    const fish = ref('fish1');
    const flower = ref('');
    const fruit = ref('fruit2');
    const placeholderFruit = ref('');
    const disabledFlower = ref('flower2');
    const clearFish = ref('fish3');
    const clearFlower = ref('flower4');
    const searchFish = ref('');
    const searchFruit = ref('');

    const field = (...children: VNode[]): VNode => h('div', { style: fieldStyle }, children);
    const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

    return (): VNode[] => [
      lbl('variant 弹出方式'),
      r(
        field(
          note('default（默认）'),
          h(Select, {
            options: fishOptions,
            value: fish.value,
            'onUpdate:value': (next: string) => {
              fish.value = next;
            },
            ariaLabel: '鱼类',
          }),
        ),
        field(
          note('game'),
          h(Select, {
            options: fruitOptions,
            value: fruit.value,
            'onUpdate:value': (next: string) => {
              fruit.value = next;
            },
            variant: 'game',
            ariaLabel: '水果',
          }),
        ),
      ),

      lbl('默认状态'),
      field(
        note(`当前选中：${fishOptions.find((option) => option.key === fish.value)?.label ?? '（空）'}`),
        h(Select, {
          options: fishOptions,
          value: fish.value,
          'onUpdate:value': (next: string) => {
            fish.value = next;
          },
          ariaLabel: '默认状态',
        }),
      ),

      lbl('自定义占位文本'),
      field(
        h(Select, {
          options: flowerOptions,
          value: flower.value,
          'onUpdate:value': (next: string) => {
            flower.value = next;
          },
          placeholder: '请选择花朵',
          ariaLabel: '请选择花朵',
        }),
        h(Select, {
          options: fruitOptions,
          value: placeholderFruit.value,
          'onUpdate:value': (next: string) => {
            placeholderFruit.value = next;
          },
          placeholder: '请选择水果',
          variant: 'game',
          ariaLabel: '请选择水果',
        }),
      ),

      lbl('禁用状态'),
      field(
        h(Select, {
          options: flowerOptions,
          value: disabledFlower.value,
          'onUpdate:value': (next: string) => {
            disabledFlower.value = next;
          },
          disabled: true,
          ariaLabel: '禁用的花朵选择',
        }),
      ),

      lbl('allowClear 一键清空'),
      r(
        field(
          h(Select, {
            options: fishOptions,
            value: clearFish.value,
            'onUpdate:value': (next: string) => {
              clearFish.value = next;
            },
            allowClear: true,
            ariaLabel: '可清除的鱼类选择',
          }),
        ),
        field(
          h(Select, {
            options: flowerOptions,
            value: clearFlower.value,
            'onUpdate:value': (next: string) => {
              clearFlower.value = next;
            },
            allowClear: true,
            ariaLabel: '可清除的花朵选择',
          }),
        ),
      ),

      lbl('showSearch 输入关键字过滤'),
      field(
        h(Select, {
          options: fishOptions,
          value: searchFish.value,
          'onUpdate:value': (next: string) => {
            searchFish.value = next;
          },
          showSearch: true,
          placeholder: '搜索鱼类',
          ariaLabel: '搜索鱼类',
        }),
        h(Select, {
          options: fruitOptions,
          value: searchFruit.value,
          'onUpdate:value': (next: string) => {
            searchFruit.value = next;
          },
          showSearch: true,
          notFoundContent: '没有这种水果',
          placeholder: '试试输入不存在的名字',
          ariaLabel: '搜索水果，带自定义空状态',
        }),
      ),
    ];
  },
});
