/**
 * Button 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 button 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Button } from '@animal-island/vue';
import {
  SearchIcon,
  StarIcon,
} from '@animal-island/vue-icons';
import { lbl, r, grid } from './shared';

export default defineComponent({
  name: 'ButtonExample',
  setup() {
    return () => [
        lbl('type 类型'),
        r(
          h(Button, { type: 'primary' }, () => 'Primary'),
          h(Button, null, () => 'Default'),
          h(Button, { type: 'dashed' }, () => 'Dashed'),
          h(Button, { type: 'text' }, () => 'Text'),
          h(Button, { type: 'link' }, () => 'Link'),
        ),
        lbl('danger / ghost / loading / disabled'),
        r(
          h(Button, { type: 'primary', danger: true }, () => 'Danger'),
          h(Button, { type: 'primary', ghost: true }, () => 'Ghost'),
          h(Button, { type: 'primary', loading: true }, () => 'Loading'),
          h(Button, { type: 'primary', disabled: true }, () => 'Disabled'),
        ),
        lbl('size 尺寸'),
        r(
          h(Button, { type: 'primary', size: 'small' }, () => 'Small'),
          h(Button, { type: 'primary', size: 'middle' }, () => 'Middle'),
          h(Button, { type: 'primary', size: 'large' }, () => 'Large'),
        ),
        lbl('icon 图标'),
        r(
          h(Button, { type: 'primary', icon: h(SearchIcon) }, () => '搜索'),
          h(Button, { icon: h(StarIcon) }, () => '收藏'),
          h(Button, { type: 'dashed', icon: h('span', '＋') }, () => '新增'),
        ),
        lbl('block 块级'),
        grid({ maxWidth: '320px' }, h(Button, { type: 'primary', block: true }, () => 'Block')),
        lbl('danger 组合'),
        r(
          h(Button, { type: 'primary', danger: true }, () => 'Primary Danger'),
          h(Button, { danger: true }, () => 'Default Danger'),
          h(Button, { type: 'dashed', danger: true }, () => 'Dashed Danger'),
          h(Button, { type: 'text', danger: true }, () => 'Text Danger'),
          h(Button, { type: 'link', danger: true }, () => 'Link Danger'),
        ),
      ];
  },
});
