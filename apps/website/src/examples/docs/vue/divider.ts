/**
 * Divider 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Divider 页面：五个 type、icon 相连分割线，
 * 以及独立的 ocean-wave（双层薄荷海浪 + 可暂停 + 静态对照）。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Divider } from '@animal-island/vue';
import {
  BeeIcon,
  FishIcon,
  FlowerIcon,
  RainbowIcon,
  StarIcon,
} from '@animal-island/vue-icons';
import { lbl, r } from './shared';

const ICONS = [BeeIcon, FishIcon, FlowerIcon, RainbowIcon, StarIcon];

export default defineComponent({
  name: 'DividerExample',
  setup() {
    const animated = ref(true);

    return (): VNode[] => [
        lbl('dashed-brown（虚线棕色，默认）'),
        h(Divider, { type: 'dashed-brown' }),

        lbl('thin（1px 细线）'),
        h(Divider, { type: 'thin' }),

        lbl('hairline（1px 细密虚线）'),
        h(Divider, { type: 'hairline' }),

        lbl('wave-yellow（黄色波浪线）'),
        h(Divider, { type: 'wave-yellow' }),

        lbl('squiggle（主题青色波浪线）'),
        h(Divider, { type: 'squiggle' }),

        lbl('icon（单图标相连分割线）'),
        ...ICONS.map((Icon, index) =>
          h('div', { key: index, style: { marginBottom: '16px' } }, [h(Divider, { icon: Icon })]),
        ),

        lbl('ocean-wave（双层薄荷海浪，可暂停）'),
        h(Divider, { type: 'ocean-wave', animated: animated.value }),
        r(
          h(
            Button,
            { size: 'small', onClick: () => (animated.value = !animated.value) },
            () => (animated.value ? '暂停海浪' : '播放海浪'),
          ),
        ),

        lbl('静态海浪对照（animated={false}）'),
        h(Divider, { type: 'ocean-wave', animated: false }),
      ];
  },
});
