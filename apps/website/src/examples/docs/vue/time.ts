/**
 * Time 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Time 页面：默认时钟卡片、game 变体、
 * 中文日期、dayjs token 自定义格式，以及用 class 覆盖 CSS 变量换色。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Time } from '@animal-island/vue';
import { lbl, grid } from './shared';

const rowStyle = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' };

/** 自定义配色：CSS 变量与卡片外观直接写在示例里，不依赖站点样式表。 */
const customCss = `
.docs-time-custom {
  --animal-time-color: #fffdf4;
  --animal-text-color-secondary: #d8f3ee;
  --animal-primary-color: #ffd166;
  --animal-primary-color-bg: #3d2a17;
  --animal-font-family: 'Noto Sans SC', 'Nunito', sans-serif;
  --animal-font-size-sm: 15px;

  background: linear-gradient(160deg, #0f4c46 0%, #137f74 55%, #19c8b9 100%);
  border-radius: 28px;
  padding: 24px 36px 18px;
  box-shadow: 0 14px 30px rgba(15, 76, 70, 0.28);
}
`;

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

      lbl('自定义配色：覆盖时钟、日期与字体的 CSS 变量（className / class）'),
      h('style', customCss),
      grid(rowStyle, h(Time, { class: 'docs-time-custom', 'aria-label': '岛屿时间' })),
    ];
  },
});
