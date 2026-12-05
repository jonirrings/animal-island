/**
 * CountUp 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/CountUp：
 * 游戏结算 → 累加计数 → 庆祝动效 → 格式化 → 缓动曲线 → 尺寸 / 风格 / 边框 → children 渲染函数。
 *
 * 整块重播靠 `<Show when={...} keyed>`：key 变化时整棵子树重建，效果与 React 换 key 一致。
 * Show 的 when 为 0 时不渲染，所以重播计数器初值取 1。
 */
import { Button, CountUp } from '@animal-island/solid';
import { Show, createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

const SCORES = [1320, 2480, 960, 3060];

/** 每捡一次材料固定增加的数量 */
const WOOD_PER_PICK = 15;

const pickScore = (current: number) => {
  const next = SCORES[Math.floor(Math.random() * SCORES.length)];
  return next === current ? SCORES[(SCORES.indexOf(next) + 1) % SCORES.length] : next;
};

export default function CountUpExample(): JSX.Element {
  const [scoreRound, setScoreRound] = createSignal(1);
  const [score, setScore] = createSignal(SCORES[0]);
  const [wood, setWood] = createSignal(0);
  const [celebrateRound, setCelebrateRound] = createSignal(1);
  const [celebrateScore, setCelebrateScore] = createSignal(2480);
  const [formatRound, setFormatRound] = createSignal(1);
  const [easingRound, setEasingRound] = createSignal(1);
  // children 渲染函数交出的 reset 存这里，供外部按钮重播（渲染函数输出位于 aria-hidden 区域）
  let resetRef: ((newStartAt?: number) => void) | undefined;

  const settle = () => {
    setScore((current) => pickScore(current));
    setScoreRound((value) => value + 1);
  };
  const replayCelebrate = () => {
    setCelebrateScore((current) => pickScore(current));
    setCelebrateRound((value) => value + 1);
  };

  return (
    <>
      {label('游戏结算：从 0 滚到本局总分，结束时庆祝一下')}
      <Show when={scoreRound()} keyed>
        <CountUp
          isCounting
          end={score()}
          duration={2}
          thousandsSeparator=","
          suffix="分"
          size="large"
          variant="island"
          celebrate
        />
      </Show>
      <div style={{ 'margin-top': '12px' }}>
        <Button size="small" onClick={settle}>
          再来一局
        </Button>
      </div>

      {label('累加计数：每捡一次木头 +15，接着上一个数往上滚')}
      {row(
        <>
          <CountUp
            isCounting
            start={Math.max(0, wood() - WOOD_PER_PICK)}
            end={wood()}
            duration={0.6}
            suffix=" 木头"
          />
          <Button size="small" onClick={() => setWood((value) => value + WOOD_PER_PICK)}>
            捡到木头 +{WOOD_PER_PICK}
          </Button>
          <Button size="small" onClick={() => setWood(0)}>
            重置
          </Button>
        </>,
      )}

      {label('庆祝动效：celebrate 开启，传 text 可以放任意文案')}
      <Show when={celebrateRound()} keyed>
        {row(
          <>
            <CountUp isCounting end={celebrateScore()} duration={1.6} suffix="分" celebrate />
            <CountUp isCounting end={celebrateScore()} duration={1.6} suffix="分" celebrate={{ text: '完美！' }} />
            <CountUp isCounting end={celebrateScore()} duration={1.6} suffix="分" celebrate={{ text: '当当！' }} />
          </>,
        )}
      </Show>
      <div style={{ 'margin-top': '12px' }}>
        <Button size="small" onClick={replayCelebrate}>
          重播
        </Button>
      </div>

      {label('格式化：千分位 / 小数位 / 前后缀')}
      <Show when={formatRound()} keyed>
        {row(
          <>
            <CountUp isCounting end={1320} duration={1.5} thousandsSeparator="," />
            <CountUp isCounting end={1320.5} duration={1.5} decimalPlaces={1} thousandsSeparator="," />
            <CountUp isCounting end={88} duration={1.5} prefix="¥" />
            <CountUp isCounting end={99.9} duration={1.5} decimalPlaces={1} decimalSeparator="," suffix="分" />
          </>,
        )}
      </Show>
      <div style={{ 'margin-top': '12px' }}>
        <Button size="small" onClick={() => setFormatRound((value) => value + 1)}>
          重播
        </Button>
      </div>

      {label('缓动曲线（同为 2 秒 7890 分）')}
      <Show when={easingRound()} keyed>
        {row(
          <>
            <CountUp isCounting end={7890} duration={2} easing="linear" thousandsSeparator="," />
            <CountUp isCounting end={7890} duration={2} easing="easeOutCubic" thousandsSeparator="," />
            <CountUp isCounting end={7890} duration={2} easing="easeOutExpo" thousandsSeparator="," />
          </>,
        )}
      </Show>
      <div style={{ 'margin-top': '12px' }}>
        <Button size="small" onClick={() => setEasingRound((value) => value + 1)}>
          重播
        </Button>
      </div>

      {label('尺寸 / 风格 / 边框')}
      {row(
        <>
          <CountUp isCounting end={960} duration={1.5} size="small" />
          <CountUp isCounting end={960} duration={1.5} />
          <CountUp isCounting end={960} duration={1.5} size="large" />
          <CountUp isCounting end={960} duration={1.5} variant="island" />
          <CountUp isCounting end={960} duration={1.5} variant="island" bordered />
        </>,
      )}

      {label('children 渲染函数：接管数字渲染，reset 可用来重播')}
      {row(
        <>
          <CountUp isCounting end={86} duration={1.2}>
            {({ value, reset }) => {
              resetRef = reset;
              return <span>第 {Math.round(value)} 关</span>;
            }}
          </CountUp>
          <Button size="small" onClick={() => resetRef?.(0)}>
            重播本关计数
          </Button>
        </>,
      )}
    </>
  );
}
