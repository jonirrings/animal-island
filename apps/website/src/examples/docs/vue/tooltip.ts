/**
 * Tooltip 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Tooltip 页面：方位矩阵、三种触发方式与
 * island / bordered 变体。气泡是绝对定位，示例外面留出空间避免被容器裁掉。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Button, Tooltip } from '@animal-island/vue';
import { lbl } from './shared';

const stageStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '24px',
  padding: '36px 24px',
} as const;

export default defineComponent({
  name: 'TooltipExample',
  setup() {
    const stage = (...children: VNode[]): VNode => h('div', { style: stageStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — 悬停显示，支持 \\n 多行'),
      stage(
        h(Tooltip, { title: '海洋最会做菜的人\n第二行也会保留' }, {
          default: () => h(Button, { size: 'small', type: 'primary' }, () => '悬停看看'),
        }),
      ),

      lbl('placement — 12 个方位（这里挑 4 个方向对照）'),
      stage(
        h(Tooltip, { title: '上方', placement: 'top' }, {
          default: () => h(Button, { size: 'small' }, () => 'top'),
        }),
        h(Tooltip, { title: '下方', placement: 'bottom' }, {
          default: () => h(Button, { size: 'small' }, () => 'bottom'),
        }),
        h(Tooltip, { title: '右上方', placement: 'right-start' }, {
          default: () => h(Button, { size: 'small' }, () => 'right-start'),
        }),
        h(Tooltip, { title: '左下方', placement: 'left-end' }, {
          default: () => h(Button, { size: 'small' }, () => 'left-end'),
        }),
      ),

      lbl('trigger — hover / focus / click'),
      stage(
        h(Tooltip, { title: '鼠标悬停出现', trigger: 'hover' }, {
          default: () => h(Button, { size: 'small' }, () => 'hover'),
        }),
        h(Tooltip, { title: '键盘聚焦出现', trigger: 'focus' }, {
          default: () => h(Button, { size: 'small' }, () => 'focus'),
        }),
        h(Tooltip, { title: '点一下固定住，再点收起', trigger: 'click' }, {
          default: () => h(Button, { size: 'small' }, () => 'click'),
        }),
      ),

      lbl('variant="island" — 有机气泡；bordered={false} 去掉描边'),
      stage(
        h(Tooltip, { title: '海风把消息吹来了', variant: 'island' }, {
          default: () => h(Button, { size: 'small', type: 'primary' }, () => 'island'),
        }),
        h(Tooltip, { title: '没有边框，只有底色', bordered: false }, {
          default: () => h(Button, { size: 'small' }, () => 'bordered=false'),
        }),
      ),

      lbl('触发元素外侧自动包一层 trigger，多行文本用 pre-line 保留换行'),
      stage(
        h(Tooltip, { title: '第一行\n第二行\n第三行', placement: 'right-end' }, {
          default: () =>
            h(
              'span',
              {
                style: {
                  display: 'inline-block',
                  padding: '8px 14px',
                  background: '#f5f0e6',
                  borderRadius: '10px',
                },
              },
              '多行提示',
            ),
        }),
      ),
    ];
  },
});
