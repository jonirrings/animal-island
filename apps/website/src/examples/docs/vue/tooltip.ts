/**
 * Tooltip 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Tooltip 页面：hover 基础用法、island 有机气泡、
 * 12 个方向、click / focus 触发、多行内容。气泡是绝对定位，示例外面留出空间避免被裁掉。
 *
 * 纯文本走 title prop；富内容（含换行、高亮）走 #title 插槽。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Button, Tooltip } from '@animal-island/vue';
import { lbl } from './shared';

const stageStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '24px',
  padding: '36px 24px',
} as const;

const stageTightStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '16px',
  padding: '12px 24px 36px',
} as const;

const placementBoxStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '12px',
} as const;

const placementRowStyle = { display: 'flex', gap: '12px' } as const;

const leftColStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  alignItems: 'flex-start',
} as const;

const rightColStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  alignItems: 'flex-end',
} as const;

const centerMarkStyle = {
  width: '80px',
  height: '80px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '16px',
  background: '#f0e8d8',
  color: '#a0936e',
  fontSize: '12px',
  fontWeight: 600,
  textAlign: 'center',
  lineHeight: 1.3,
  flexShrink: 0,
} as const;

const inputStyle = {
  padding: '8px 16px',
  borderRadius: '50px',
  border: '2px solid #c4b89e',
  background: 'rgb(247, 243, 223)',
  fontFamily: 'inherit',
  fontSize: '14px',
  color: '#725d42',
  outline: 'none',
} as const;

const button = (text: string, props: Record<string, unknown> = {}): VNode =>
  h(Button, { size: 'small', ...props }, () => text);

/** 左 / 右侧方向的多行标题：箭头说明跟着方向走。 */
const arrowTitle = (label: string, side: string) => (): VNode[] => [
  h('span', null, label),
  h('br'),
  h('span', null, `箭头在${side}`),
  h('br'),
  h('span', null, '指向触发按钮'),
];

export default defineComponent({
  name: 'TooltipExample',
  setup() {
    const stage = (...children: VNode[]): VNode => h('div', { style: stageStyle }, children);
    const stageTight = (...children: VNode[]): VNode => h('div', { style: stageTightStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — hover 触发'),
      stage(
        h(Tooltip, { title: '提示文字' }, {
          default: () => button('Hover 我', { type: 'primary' }),
        }),
      ),

      lbl('风格 — island 不规则气泡'),
      stage(
        h(Tooltip, { title: '标准矩形气泡', placement: 'top' }, {
          default: () => button('default'),
        }),
        h(Tooltip, { title: '无边框矩形', placement: 'top', bordered: false }, {
          default: () => button('default 无边框'),
        }),
        h(
          Tooltip,
          { variant: 'island', bordered: true, placement: 'top' },
          {
            default: () => button('island 有边框'),
            title: () => [
              h('span', null, ['钓到', h('span', { style: { color: '#d4834a' } }, '石头'), '了！']),
              h('br'),
              h('span', null, '竟然连这种都能钓起来…'),
            ],
          },
        ),
        h(
          Tooltip,
          { variant: 'island', bordered: false, placement: 'top' },
          {
            default: () => button('island 无边框'),
            title: () => [
              h('span', null, '无边框有机气泡'),
              h('br'),
              h('span', null, '圆点指示方向'),
            ],
          },
        ),
      ),

      lbl('12 个方向'),
      stageTight(
        h('div', { style: placementBoxStyle }, [
          h('div', { style: placementRowStyle }, [
            h(Tooltip, { title: 'top-start', placement: 'top-start' }, {
              default: () => button('top-start'),
            }),
            h(Tooltip, { title: 'top', placement: 'top' }, {
              default: () => button('top'),
            }),
            h(Tooltip, { title: 'top-end', placement: 'top-end' }, {
              default: () => button('top-end'),
            }),
          ]),

          h('div', { style: { display: 'flex', alignItems: 'center', gap: '48px' } }, [
            h('div', { style: leftColStyle }, [
              h(Tooltip, { placement: 'left-start' }, {
                default: () => button('left-start'),
                title: arrowTitle('left-start', '右侧'),
              }),
              h(Tooltip, { placement: 'left' }, {
                default: () => button('left'),
                title: arrowTitle('left', '右侧'),
              }),
              h(Tooltip, { placement: 'left-end' }, {
                default: () => button('left-end'),
                title: arrowTitle('left-end', '右侧'),
              }),
            ]),

            h('div', { style: centerMarkStyle }, ['12', h('br'), 'placements']),

            h('div', { style: rightColStyle }, [
              h(Tooltip, { placement: 'right-start' }, {
                default: () => button('right-start'),
                title: arrowTitle('right-start', '左侧'),
              }),
              h(Tooltip, { placement: 'right' }, {
                default: () => button('right'),
                title: arrowTitle('right', '左侧'),
              }),
              h(Tooltip, { placement: 'right-end' }, {
                default: () => button('right-end'),
                title: arrowTitle('right-end', '左侧'),
              }),
            ]),
          ]),

          h('div', { style: placementRowStyle }, [
            h(Tooltip, { title: 'bottom-start', placement: 'bottom-start' }, {
              default: () => button('bottom-start'),
            }),
            h(Tooltip, { title: 'bottom', placement: 'bottom' }, {
              default: () => button('bottom'),
            }),
            h(Tooltip, { title: 'bottom-end', placement: 'bottom-end' }, {
              default: () => button('bottom-end'),
            }),
          ]),
        ]),
      ),

      lbl('触发方式 — click'),
      stage(
        h(Tooltip, { title: '点击触发，再点关闭', trigger: 'click', placement: 'bottom' }, {
          default: () => button('Click 触发'),
        }),
      ),

      lbl('触发方式 — focus'),
      stage(
        h(Tooltip, { title: '聚焦时显示', trigger: 'focus', placement: 'right' }, {
          default: () => h('input', { type: 'text', placeholder: '点击输入框聚焦', style: inputStyle }),
        }),
      ),

      lbl('多行内容'),
      stage(
        h(
          Tooltip,
          { placement: 'top' },
          {
            default: () => button('多行 JSX'),
            title: () => [
              h('span', null, '第一行文字'),
              h('br'),
              h('span', null, '第二行文字'),
              h('br'),
              h('span', null, '第三行文字'),
            ],
          },
        ),
        h(Tooltip, { title: '第一行\n第二行\n第三行', placement: 'top' }, {
          default: () => button('换行符 \\n'),
        }),
        h(
          Tooltip,
          {
            title: '这是一段比较长的提示文字，用来测试 Tooltip 的自动换行效果。当文字超过最大宽度时会自动换行。',
            placement: 'top',
          },
          { default: () => button('自动换行长文本') },
        ),
      ),
    ];
  },
});
