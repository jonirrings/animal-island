/**
 * Drawer 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Drawer：
 * 四个方向（右 / 左 / 顶 / 底）→ 关闭景深（pushBackground=false）。
 * 参考站没单独开「自定义宽高」小节，这里补一条，把契约的 width / height 也演示出来。
 *
 * 抽屉关闭时仍留在 DOM 里（inert），这是退场动画的前提；Esc、点击遮罩、右上角
 * 关闭按钮与 footer 里的按钮都走 onClose。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Drawer } from '@animal-island/vue';
import { lbl, r } from './shared';

type Placement = 'left' | 'right' | 'top' | 'bottom';

interface OpenOptions {
  push?: boolean;
  width?: number;
  height?: number;
}

export default defineComponent({
  name: 'DrawerExample',
  setup() {
    const open = ref(false);
    const placement = ref<Placement>('right');
    const push = ref(true);
    const width = ref(378);
    const height = ref(300);

    const show = (next: Placement, options: OpenOptions = {}) => {
      placement.value = next;
      push.value = options.push ?? true;
      width.value = options.width ?? 378;
      height.value = options.height ?? 300;
      open.value = true;
    };
    const close = () => {
      open.value = false;
    };

    return (): VNode[] => [
      lbl('四个方向：右侧（默认）/ 左侧 / 顶部 / 底部'),
      r(
        h(Button, { type: 'primary', onClick: () => show('right') }, () => '右侧抽屉'),
        h(Button, { type: 'primary', onClick: () => show('left') }, () => '左侧抽屉'),
        h(Button, { type: 'primary', onClick: () => show('top') }, () => '顶部抽屉'),
        h(Button, { type: 'primary', onClick: () => show('bottom') }, () => '底部抽屉'),
      ),

      lbl('关闭景深（pushBackground={false}）'),
      r(h(Button, { onClick: () => show('right', { push: false }) }, () => '关闭景深')),

      lbl('自定义宽高（width / height）'),
      r(
        h(Button, { onClick: () => show('right', { width: 520 }) }, () => '宽抽屉 width=520'),
        h(Button, { onClick: () => show('bottom', { height: 420 }) }, () => '高抽屉 height=420'),
      ),

      h(
        Drawer,
        {
          open: open.value,
          title: '岛屿档案',
          placement: placement.value,
          width: width.value,
          height: height.value,
          pushBackground: push.value,
          footer: h('div', { style: { display: 'flex', gap: '8px' } }, [
            h(Button, { onClick: close }, () => '再想想'),
            h(Button, { type: 'primary', onClick: close }, () => '知道了'),
          ]),
          onClose: close,
        },
        {
          default: () => [
            h('p', `抽屉从 ${placement.value} 侧滑入，页面主体同时缩小，形成景深。`),
            h(
              'p',
              { style: { marginTop: '8px', opacity: 0.8 } },
              'Esc、点击遮罩或右上角关闭按钮都能收起；焦点留在面板内循环。',
            ),
          ],
        },
      ),
    ];
  },
});
