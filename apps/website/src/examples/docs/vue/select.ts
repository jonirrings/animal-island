/**
 * Select 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Select 页面：搜索、清除、game 变体、
 * 自定义空状态、受控与禁用。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Select } from '@animal-island/vue';
import { lbl } from './shared';

const options = [
  { key: 'island', label: '彩虹岛' },
  { key: 'museum', label: '博物馆岛' },
  { key: 'music', label: '音乐岛' },
  { key: 'fishing', label: '钓鱼岛' },
  { key: 'garden', label: '园艺岛' },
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
    const value = ref('museum');
    const field = (...children: VNode[]): VNode => h('div', { style: fieldStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — 点击展开，方向键导航，Enter 选中'),
      field(h(Select, { options, placeholder: '选一座岛', ariaLabel: '选择岛屿' })),

      lbl('showSearch — 触发区变成输入框，输入即过滤'),
      field(
        h(Select, { options, showSearch: true, placeholder: '搜索岛屿', ariaLabel: '搜索岛屿' }),
        h(Select, {
          options,
          showSearch: true,
          notFoundContent: '没有这座岛',
          placeholder: '试试输入不存在的名字',
          ariaLabel: '无匹配文案',
        }),
      ),

      lbl('allowClear — 悬停时出现清除按钮'),
      field(h(Select, { options, defaultValue: 'museum', allowClear: true, ariaLabel: '可清除的选择' })),

      lbl('variant="game" — 贴触发区侧边弹出'),
      field(
        h(Select, { options, variant: 'game', defaultValue: 'music', ariaLabel: '游戏化选择' }),
      ),

      lbl('受控 value + onChange'),
      field(
        h(Select, {
          options,
          value: value.value,
          'onUpdate:value': (next: string) => {
            value.value = next;
          },
          ariaLabel: '受控选择',
        }),
      ),
      h('p', { class: 'docs-preview__note' }, `当前选中：${value.value || '（空）'}`),

      lbl('禁用'),
      field(h(Select, { options, disabled: true, placeholder: '不可选', ariaLabel: '禁用的选择' })),
    ];
  },
});
