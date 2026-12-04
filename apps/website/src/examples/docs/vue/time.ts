/**
 * Time 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Time 页面：默认时钟卡片、game 变体、
 * 中文日期与 dayjs token 自定义格式。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Time } from '@animal-island/vue';
import { lbl, grid } from './shared';

const rowStyle = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' };

export default defineComponent({
  name: 'TimeExample',
  setup() {
    return (): VNode[] => [
      lbl('默认时钟卡片（每秒刷新）'),
      grid(rowStyle, h(Time)),

      lbl('variant="game" — 竖排 HUD：时间 / 分割线 / 月日 + 周几'),
      grid(rowStyle, h(Time, { variant: 'game' }), h(Time, { variant: 'game', locale: 'zh-cn' })),

      lbl('locale="zh-cn" — 内置中文星期与月日'),
      grid(rowStyle, h(Time, { locale: 'zh-cn' })),

      lbl('weekdayFormat / dateFormat — 用 dayjs 核心 token 定制'),
      grid(
        rowStyle,
        h(Time, { weekdayFormat: 'ddd', dateFormat: 'YYYY/MM/DD' }),
        h(Time, { locale: 'zh-cn', weekdayFormat: 'ddd', dateFormat: 'YYYY年M月D日' }),
      ),
    ];
  },
});
