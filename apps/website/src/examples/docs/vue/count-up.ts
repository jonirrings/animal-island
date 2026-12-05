/**
 * CountUp 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/CountUp：
 * 游戏结算 → 累加计数 → 庆祝动效 → 格式化 → 缓动曲线 → 尺寸 / 风格 / 边框 → children 渲染函数。
 *
 * 整块重播靠换 key：Vue 的 key 变化会重建子树，动画从 start 重放。
 * children 渲染函数交出的 reset 存在普通对象里交给外部按钮，避免渲染期写 ref 触发重渲染。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, CountUp } from '@animal-island/vue';
import { lbl, r } from './shared';

const SCORES = [1320, 2480, 960, 3060];

/** 每捡一次材料固定增加的数量 */
const WOOD_PER_PICK = 15;

const pickScore = (current: number) => {
  const next = SCORES[Math.floor(Math.random() * SCORES.length)] ?? SCORES[0];
  return next === current ? SCORES[(SCORES.indexOf(next) + 1) % SCORES.length] ?? next : next;
};

export default defineComponent({
  name: 'CountUpExample',
  setup() {
    const scoreRound = ref(0);
    const score = ref(SCORES[0]);
    const wood = ref(0);
    const celebrateRound = ref(0);
    const celebrateScore = ref(2480);
    const formatRound = ref(0);
    const easingRound = ref(0);
    // children 渲染函数交出的 reset：普通对象持有，不参与响应式
    const resetHolder: { current: ((newStartAt?: number) => void) | null } = { current: null };

    const settle = () => {
      score.value = pickScore(score.value);
      scoreRound.value += 1;
    };
    const replayCelebrate = () => {
      celebrateScore.value = pickScore(celebrateScore.value);
      celebrateRound.value += 1;
    };

    return (): VNode[] => [
      lbl('游戏结算：从 0 滚到本局总分，结束时庆祝一下'),
      h(CountUp, {
        key: `score-${scoreRound.value}`,
        isCounting: true,
        end: score.value,
        duration: 2,
        thousandsSeparator: ',',
        suffix: '分',
        size: 'large',
        variant: 'island',
        celebrate: true,
      }),
      h('div', { style: { marginTop: '12px' } }, [
        h(Button, { size: 'small', onClick: settle }, () => '再来一局'),
      ]),

      lbl('累加计数：每捡一次木头 +15，接着上一个数往上滚'),
      r(
        h(CountUp, {
          isCounting: true,
          start: Math.max(0, wood.value - WOOD_PER_PICK),
          end: wood.value,
          duration: 0.6,
          suffix: ' 木头',
        }),
        h(
          Button,
          { size: 'small', onClick: () => (wood.value += WOOD_PER_PICK) },
          () => `捡到木头 +${WOOD_PER_PICK}`,
        ),
        h(Button, { size: 'small', onClick: () => (wood.value = 0) }, () => '重置'),
      ),

      lbl('庆祝动效：celebrate 开启，传 text 可以放任意文案'),
      r(
        h(CountUp, {
          key: `plain-${celebrateRound.value}`,
          isCounting: true,
          end: celebrateScore.value,
          duration: 1.6,
          suffix: '分',
          celebrate: true,
        }),
        h(CountUp, {
          key: `perfect-${celebrateRound.value}`,
          isCounting: true,
          end: celebrateScore.value,
          duration: 1.6,
          suffix: '分',
          celebrate: { text: '完美！' },
        }),
        h(CountUp, {
          key: `ding-${celebrateRound.value}`,
          isCounting: true,
          end: celebrateScore.value,
          duration: 1.6,
          suffix: '分',
          celebrate: { text: '当当！' },
        }),
      ),
      h('div', { style: { marginTop: '12px' } }, [
        h(Button, { size: 'small', onClick: replayCelebrate }, () => '重播'),
      ]),

      lbl('格式化：千分位 / 小数位 / 前后缀'),
      h('div', { key: `format-${formatRound.value}` }, [
        r(
          h(CountUp, { isCounting: true, end: 1320, duration: 1.5, thousandsSeparator: ',' }),
          h(CountUp, {
            isCounting: true,
            end: 1320.5,
            duration: 1.5,
            decimalPlaces: 1,
            thousandsSeparator: ',',
          }),
          h(CountUp, { isCounting: true, end: 88, duration: 1.5, prefix: '¥' }),
          h(CountUp, {
            isCounting: true,
            end: 99.9,
            duration: 1.5,
            decimalPlaces: 1,
            decimalSeparator: ',',
            suffix: '分',
          }),
        ),
      ]),
      h('div', { style: { marginTop: '12px' } }, [
        h(Button, { size: 'small', onClick: () => (formatRound.value += 1) }, () => '重播'),
      ]),

      lbl('缓动曲线（同为 2 秒 7890 分）'),
      h('div', { key: `easing-${easingRound.value}` }, [
        r(
          h(CountUp, { isCounting: true, end: 7890, duration: 2, easing: 'linear', thousandsSeparator: ',' }),
          h(CountUp, {
            isCounting: true,
            end: 7890,
            duration: 2,
            easing: 'easeOutCubic',
            thousandsSeparator: ',',
          }),
          h(CountUp, {
            isCounting: true,
            end: 7890,
            duration: 2,
            easing: 'easeOutExpo',
            thousandsSeparator: ',',
          }),
        ),
      ]),
      h('div', { style: { marginTop: '12px' } }, [
        h(Button, { size: 'small', onClick: () => (easingRound.value += 1) }, () => '重播'),
      ]),

      lbl('尺寸 / 风格 / 边框'),
      r(
        h(CountUp, { isCounting: true, end: 960, duration: 1.5, size: 'small' }),
        h(CountUp, { isCounting: true, end: 960, duration: 1.5 }),
        h(CountUp, { isCounting: true, end: 960, duration: 1.5, size: 'large' }),
        h(CountUp, { isCounting: true, end: 960, duration: 1.5, variant: 'island' }),
        h(CountUp, { isCounting: true, end: 960, duration: 1.5, variant: 'island', bordered: true }),
      ),

      lbl('children 渲染函数：接管数字渲染，reset 可用来重播'),
      r(
        h(
          CountUp,
          { isCounting: true, end: 86, duration: 1.2 },
          {
            default: ({ value, reset }: { value: number; reset: (newStartAt?: number) => void }) => {
              resetHolder.current = reset;
              return h('span', `第 ${Math.round(value)} 关`);
            },
          },
        ),
        h(Button, { size: 'small', onClick: () => resetHolder.current?.(0) }, () => '重播本关计数'),
      ),
    ];
  },
});
