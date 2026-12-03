/**
 * Loading 组件的文档示例。
 *
 * 文档站不能直接渲染全屏遮罩（`position: fixed` 会盖住整页），
 * 因此每条示例都用 `style` 把遮罩约束成一块可见区域 —— 这是 `style` prop 的正常用法，
 * 组件本身的行为（雪花、帆船、淡出、圆形扩散）不受影响。
 */

import { defineComponent, h, onBeforeUnmount, ref, type VNode } from 'vue';
import { Button, Loading } from '@animal-island/vue';
import { lbl } from './shared';

/** 把全屏遮罩收进一块面板里，便于在文档页内观察。 */
const panel = {
  position: 'relative',
  inset: 'auto',
  height: '200px',
  borderRadius: '16px',
  overflow: 'hidden',
};

export default defineComponent({
  name: 'LoadingExample',
  setup() {
    const open = ref(false);
    let timer: ReturnType<typeof setTimeout> | undefined;

    const show = () => {
      open.value = true;
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(() => {
        open.value = false;
      }, 1_400);
    };

    onBeforeUnmount(() => {
      if (timer !== undefined) clearTimeout(timer);
    });

    return (): VNode[] => [
      lbl('type=snow：全屏落雪（文档页内收进面板）'),
      h(Loading, { style: panel, tip: '正在收集雪花…' }),

      lbl('type=circle：帆船 + 圆形扩散'),
      h(Loading, { type: 'circle', style: panel, tip: '岛屿正在靠岸…' }),

      lbl('showBoat=false：只留遮罩'),
      h(Loading, { type: 'circle', showBoat: false, style: { ...panel, height: '140px' } }),

      lbl('active 切换：关闭时按 fadeDuration 淡出'),
      h('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px' } }, [
        h(Button, { size: 'small', type: 'primary', onClick: show }, () => '打开 Loading'),
        h(Button, { size: 'small', onClick: () => { open.value = false; } }, () => '关闭'),
      ]),
      h(Loading, {
        active: open.value,
        fadeDuration: 0.6,
        style: { ...panel, height: '160px' },
        tip: '1.4 秒后自动收起',
      }),
    ];
  },
});
