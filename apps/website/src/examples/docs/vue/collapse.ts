/**
 * Collapse 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo/components/Collapse 的段落：基础用法（两条 FAQ）、
 * defaultExpanded、disabled。参考站没有受控示例，这里按契约补一条
 * expanded + onExpandedChange，保证受控写法也有落点。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Collapse } from '@animal-island/vue';
import { lbl } from './shared';

const panel = { maxWidth: '720px' };

export default defineComponent({
  name: 'CollapseExample',
  setup() {
    const expanded = ref(false);

    return (): VNode[] => [
      lbl('基础用法'),
      h('div', { style: panel }, [
        h(Collapse, {
          question: '1 座岛可以登录多少名用户？',
          answer: h('p', '1 座岛最多可以容纳 8 位居民（用户）。'),
        }),
        h(Collapse, {
          question: '可以多少人一起玩？',
          answer: h('p', '同住 1 座岛的居民最多 4 人一起游玩，通过通讯最多 8 人。'),
        }),
      ]),
      lbl('defaultExpanded 默认展开'),
      h('div', { style: panel }, [
        h(Collapse, {
          question: '这个问题默认展开',
          answer: h('p', '答案已经展示出来了，可以点击收起。'),
          defaultExpanded: true,
        }),
      ]),
      lbl('disabled 禁用状态'),
      h('div', { style: panel }, [
        h(Collapse, {
          question: '这个问题已被禁用（无法展开）',
          answer: h('p', '这段文字不应该被看到。'),
          disabled: true,
        }),
      ]),
      lbl('受控展开（expanded + onExpandedChange）'),
      h('div', { style: panel }, [
        h(Collapse, {
          question: '受控展开的问题',
          answer: h('p', '展开态由外部 state 决定，点击时回调 expanded-change。'),
          expanded: expanded.value,
          onExpandedChange: (value: boolean) => {
            expanded.value = value;
          },
        }),
      ]),
    ];
  },
});
