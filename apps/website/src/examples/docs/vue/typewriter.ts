/**
 * Typewriter 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Typewriter 页面：基础用法（trigger 重播）
 * 与「保留多行与富内容」两段。trigger 值变化即重播，是 demo 里唯一的交互点。
 */

import { Button, Typewriter } from '@animal-island/vue';
import { defineComponent, h, ref, type VNode } from 'vue';
import { lbl } from './shared';

export default defineComponent({
  name: 'TypewriterExample',
  setup() {
    const replay = ref(0);

    return (): VNode[] => [
      lbl('基础用法（trigger 变化即重播）'),
      h('div', { style: { minHeight: '48px', fontSize: '16px', lineHeight: '1.8' } }, [
        h(Typewriter, { trigger: replay.value }, () => '你好，欢迎来到动物岛！今天的天气真不错呢～'),
      ]),

      lbl('保留多行与富内容（速度 40ms）'),
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '8px',
            fontSize: '15px',
            lineHeight: '1.9',
          },
        },
        [
          h(Typewriter, { speed: 40, trigger: replay.value }, () => [
            h('div', '第一行：钓到石头了！'),
            h('div', '第二行：竟然连这种都能钓起来...'),
            h('div', { style: { color: '#fd9303', fontWeight: '700' } }, '第三行：继续加油吧！'),
          ]),
        ],
      ),

      h('div', { class: 'docs-preview__row', style: { marginTop: '16px' } }, [
        h(Button, { type: 'primary', onClick: () => (replay.value += 1) }, () => '重新播放'),
      ]),
    ];
  },
});
