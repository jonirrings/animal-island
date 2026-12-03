/**
 * Cursor 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 cursor 一个组件的形态展示。
 *
 * 两条示例都把文字直接放进 Cursor，不再套一层铺满的 div：
 * scoped 模式下 `.animal-cursor--scoped *` 会把所有后代设成 `cursor: auto`，
 * 容器自身才是自定义光标。里面再垫一个铺满的 div，鼠标永远是落在那个 div 上，
 * 看到的就成了浏览器默认箭头（这不是组件缺陷，上游 CSS 也是这么定义的）。
 */

import { defineComponent, h } from 'vue';
import { Cursor } from '@animal-island/vue';
import { lbl } from './shared';

/** 让 Cursor 自己成为可见的悬停面：内边距与底色挂在它身上，不挂在子元素上。 */
/** 让 Cursor 自己成为可见的悬停面：内边距与底色挂在它身上，不挂在子元素上。
 *  底色与卡片同为 #fffdf7，必须换成更深的米色并加虚线框，否则看不出可悬停的范围。 */
const surface = {
  padding: '16px 20px',
  background: '#faf8f3',
  border: '1px dashed #d8ccb4',
  borderRadius: '12px',
};

export default defineComponent({
  name: 'CursorExample',
  setup() {
    return () => [
      lbl('默认 forceAll（容器内所有元素都用手绘箭头）'),
      h(Cursor, { style: surface }, () => [
        '鼠标移入后整块区域都是手绘箭头，包括 ',
        h('a', { href: '#docs-main' }, '链接'),
        '。',
      ]),

      lbl('forceAll=false（容器自身用箭头，交互元素保留语义）'),
      h(Cursor, { forceAll: false, style: surface }, () => [
        '鼠标移入会变成手绘箭头，里面的 ',
        h('a', { href: '#docs-main' }, '链接'),
        ' 仍是 pointer。',
      ]),

      lbl('type=raindrop'),
      h(Cursor, { type: 'raindrop', style: surface }, () => '蓝色雨滴光标'),
    ];
  },
});
