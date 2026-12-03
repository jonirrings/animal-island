/**
 * Countdown 组件的文档示例。
 *
 * 挂载时取一次基准时间：value 若每次渲染都重算，计时器会被反复重启。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Countdown } from '@animal-island/vue';
import { lbl, grid } from './shared';

export default defineComponent({
  name: 'CountdownExample',
  setup() {
    // 基准时间只在挂载与点「重新计时」时变化：value 若每次渲染都重算，
    // 计时器会被反复重启（永远读不到真实倒数）。
    const base = ref(Date.now());
    const shortDeadline = ref(Date.now() + 8_000);
    const finished = ref(false);

    const restartShort = () => {
      finished.value = false;
      shortDeadline.value = Date.now() + 10_000;
    };

    return (): VNode[] => [
      lbl('基础用法（默认 HH:mm:ss）'),
      h('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px' } }, [
        h(Button, { size: 'small', type: 'primary', onClick: () => { base.value = Date.now(); } }, () => '重新计时'),
      ]),
      h(Countdown, { value: base.value + 3_600_000 * 2 }),

      lbl('size 尺寸'),
      grid(
        { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' },
        h(Countdown, { value: base.value + 3_725_000, size: 'small' }),
        h(Countdown, { value: base.value + 3_725_000, size: 'middle' }),
        h(Countdown, { value: base.value + 3_725_000, size: 'large' }),
      ),

      lbl('variant=island / prefix'),
      h(Countdown, { value: base.value + 62_000, variant: 'island', prefix: '限时' }),

      lbl('format 支持 DD 与字面量'),
      h(Countdown, { value: base.value + (86_400 + 3_600 + 65) * 1_000, format: 'DD 天 HH:mm:ss' }),

      lbl('bordered 数字块带边框'),
      h(Countdown, { value: base.value + 90_000, bordered: true }),

      lbl('reminder：60 秒转橙、10 秒转红'),
      grid(
        { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' },
        h(Countdown, { value: base.value + 45_000, reminder: true, bordered: true }),
        h(Countdown, { value: base.value + 8_000, reminder: true, bordered: true }),
      ),

      lbl('reminder 自定义规则（20 秒紫色）'),
      h(Countdown, {
        value: base.value + 15_000,
        reminder: [{ seconds: 20, color: '#b77dee' }],
        bordered: true,
      }),

      lbl('shake：最后 10 秒抖动，3 秒转急促'),
      h(Countdown, { value: base.value + 7_000, shake: true, bordered: true }),

      lbl('onFinish 回调（归零后停表）'),
      h('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px' } }, [
        h(Button, { size: 'small', onClick: restartShort }, () => '再来 10 秒'),
      ]),
      h(Countdown, {
        value: shortDeadline.value,
        prefix: finished.value ? '已结束' : '商店关门还有',
        size: 'large',
        reminder: true,
        shake: true,
        bordered: true,
        onFinish: () => { finished.value = true; },
      }),
    ];
  },
});
