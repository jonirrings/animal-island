/**
 * Image 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Image 页面：点击预览、三种相框、底色与加载失败。
 * 插画用文档站自己的 `/img/example.svg`，不依赖包内图片资源。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Image, type ImageColor } from '@animal-island/vue';
import { lbl, grid, r } from './shared';

const rowStyle = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' };
const COLORS: ImageColor[] = ['app-teal', 'app-blue', 'app-yellow'];

export default defineComponent({
  name: 'ImageExample',
  setup() {
    // 失败占位要在组件挂载之后才可靠：SSR 阶段的 img 在 hydrate 前就已 404，
    // load / error 事件早于水合完成，框架不会补发。所以这里用按钮在挂载后换地址。
    const src = ref('/img/example.svg');
    const toggle = () => {
      src.value = src.value === '/img/missing.svg' ? '/img/example.svg' : '/img/missing.svg';
    };

    return (): VNode[] => [
      lbl('点击预览（preview 默认开启，ESC / 遮罩 / 关闭按钮均可关闭）'),
      grid(
        rowStyle,
        h(Image, { src: '/img/example.svg', alt: '点击预览大图', width: 330, height: 200, lazy: true }),
      ),

      lbl('相框类型 — default 大圆角 / bordered 小圆角 / stamp 邮票齿孔'),
      grid(
        rowStyle,
        h(Image, { src: '/img/example.svg', alt: '默认相框', width: 330, height: 200, preview: false }),
        h(Image, {
          src: '/img/example.svg',
          alt: '边框相框',
          width: 330,
          height: 200,
          variant: 'bordered',
          preview: false,
        }),
        h(Image, {
          src: '/img/example.svg',
          alt: '邮票相框',
          width: 210,
          height: 154,
          variant: 'stamp',
          stampYear: '2026',
          preview: false,
        }),
      ),

      lbl('color 底色（仅 bordered 相框生效）'),
      grid(
        rowStyle,
        ...COLORS.map((color) =>
          h(Image, {
            key: color,
            src: '/img/example.svg',
            alt: `${color} 底色`,
            width: 220,
            height: 140,
            color,
            variant: 'bordered',
            preview: false,
          }),
        ),
      ),

      lbl('加载失败占位（点按钮把地址换成不存在的文件）'),
      r(
        h(
          Button,
          { size: 'small', onClick: toggle },
          () => (src.value === '/img/missing.svg' ? '换回正常图片' : '触发加载失败'),
        ),
      ),
      grid(
        rowStyle,
        h(Image, { src: src.value, alt: '加载失败演示', width: 210, height: 210, preview: false }),
      ),
    ];
  },
});
