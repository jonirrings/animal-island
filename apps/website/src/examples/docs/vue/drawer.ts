/**
 * Drawer 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Drawer 页面：右 / 左 / 底部三个方向，
 * 以及关闭背景下沉的开关。抽屉关闭时仍留在 DOM 里（inert），这是退场动画的前提。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Drawer } from '@animal-island/vue';
import { lbl, r } from './shared';

type Placement = 'left' | 'right' | 'bottom';

export default defineComponent({
  name: 'DrawerExample',
  setup() {
    const open = ref(false);
    const placement = ref<Placement>('right');
    const push = ref(true);

    const show = (next: Placement, nextPush = true) => {
      placement.value = next;
      push.value = nextPush;
      open.value = true;
    };
    const close = () => {
      open.value = false;
    };

    return (): VNode[] => [
      lbl('三个方向：右侧（默认）/ 左侧 / 底部'),
      r(
        h(Button, { type: 'primary', onClick: () => show('right') }, () => '右侧抽屉'),
        h(Button, { onClick: () => show('left') }, () => '左侧抽屉'),
        h(Button, { onClick: () => show('bottom') }, () => '底部抽屉'),
      ),

      lbl('pushBackground={false} — 关闭背景下沉景深'),
      r(h(Button, { onClick: () => show('right', false) }, () => '不推背景')),

      h(
        Drawer,
        {
          open: open.value,
          title: '岛屿档案',
          placement: placement.value,
          width: 378,
          height: 300,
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
