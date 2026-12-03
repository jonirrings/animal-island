/**
 * NoData 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 no-data 一个组件的形态展示。
 */

import { defineComponent, ref, h, type VNode } from 'vue';
import {
  Button,
  Input,
  NoData,
} from '@animal-island/vue';
import { lbl, grid } from './shared';

const noDataQuery = ref('星星');
const noDataIslands = (query: string) =>
  ['薄荷岛', '蜜桃岛', '珊瑚岛'].filter((name) => name.includes(query));

export default defineComponent({
  name: 'NoDataExample',
  setup() {
    const noDataQuery = ref('星星');
    const noDataIslands = (query: string) =>
      ['薄荷岛', '蜜桃岛', '珊瑚岛'].filter((name) => name.includes(query));

    return () => [
        lbl('default / search / simple'),
        grid(
          { display: 'grid', gap: '12px', width: '100%' },
          h(NoData),
          h(NoData, { variant: 'search' }),
          h(NoData, { variant: 'simple', title: '没有内容' }),
        ),
        lbl('description + extra 操作区'),
        h(NoData, {
          title: '暂无数据',
          description: '试试换个关键词，或稍后再来。',
          extra: h(Button, { size: 'small' }, () => '重试'),
        }),
        lbl('bordered 边框'),
        h(NoData, { bordered: true, title: '带虚线边框' }),
        lbl('size 三档'),
        grid(
          { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', width: '100%' },
          h(NoData, { size: 'small', bordered: true, title: '小尺寸' }),
          h(NoData, { size: 'medium', bordered: true, title: '标准尺寸' }),
          h(NoData, { size: 'large', bordered: true, title: '大尺寸' }),
        ),
        lbl('icon=null（仅文字）'),
        h(NoData, {
          icon: null,
          title: '仅文字提示',
          description: '图标、标题、说明与操作区都可以单独配置。',
        }),
        lbl('搜索无结果 + extra 中的恢复动作'),
        grid(
          { width: '100%', maxWidth: '360px' },
          h(Input, {
            placeholder: '搜索岛屿名称',
            // Vue 的 Input 受控走 v-model（modelValue + onUpdate:modelValue）。
            modelValue: noDataQuery.value,
            'onUpdate:modelValue': (value: string | undefined) => {
              noDataQuery.value = value ?? '';
            },
          }),
        ),
        ...(noDataIslands(noDataQuery.value).length > 0
          ? [
              h(
                'ul',
                { 'aria-label': '岛屿搜索结果', style: { fontSize: '14px', lineHeight: '1.9' } },
                noDataIslands(noDataQuery.value).map((name) => h('li', name)),
              ),
            ]
          : [
              h(NoData, {
                variant: 'search',
                title: `没有找到“${noDataQuery.value}”`,
                description: '试试其他名称，或清除条件查看全部岛屿。',
                extra: h(
                  Button,
                  {
                    size: 'small',
                    onClick: () => {
                      noDataQuery.value = '';
                    },
                  },
                  () => '清除搜索',
                ),
              }),
            ]),
      ];
  },
});
