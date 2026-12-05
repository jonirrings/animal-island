/**
 * CountUp 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/CountUp：
 * 游戏结算 → 累加计数 → 庆祝动效 → 格式化 → 缓动曲线 → 尺寸 / 风格 / 边框 → children 渲染函数。
 *
 * 需要整块重播的小节用「换 key」实现：key 变化时 React 重建子树，动画从 start 重放。
 */
import { Button, CountUp } from '@animal-island/react';
import { useRef, useState } from 'react';
import { label, row } from './shared';

const SCORES = [1320, 2480, 960, 3060];

/** 每捡一次材料固定增加的数量 */
const WOOD_PER_PICK = 15;

const pickScore = (current: number) => {
  const next = SCORES[Math.floor(Math.random() * SCORES.length)] ?? SCORES[0];
  return next === current ? SCORES[(SCORES.indexOf(next) + 1) % SCORES.length] ?? next : next;
};

export default function CountUpExample() {
  const [scoreRound, setScoreRound] = useState(0);
  const [score, setScore] = useState(SCORES[0]);
  const [wood, setWood] = useState(0);
  const [celebrateRound, setCelebrateRound] = useState(0);
  const [celebrateScore, setCelebrateScore] = useState(2480);
  const [formatRound, setFormatRound] = useState(0);
  const [easingRound, setEasingRound] = useState(0);
  // children 渲染函数交出的 reset 存这里，供外部按钮重播（渲染函数输出位于 aria-hidden 区域）
  const resetRef = useRef<((newStartAt?: number) => void) | null>(null);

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
      <CountUp
        key={`score-${scoreRound}`}
        isCounting
        end={score}
        duration={2}
        thousandsSeparator=","
        suffix="分"
        size="large"
        variant="island"
        celebrate
      />
      <div style={{ marginTop: 12 }}>
        <Button size="small" onClick={settle}>
          再来一局
        </Button>
      </div>

      {label('累加计数：每捡一次木头 +15，接着上一个数往上滚')}
      {row(
        <>
          <CountUp
            isCounting
            start={Math.max(0, wood - WOOD_PER_PICK)}
            end={wood}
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
      {row(
        <>
          <CountUp
            key={`plain-${celebrateRound}`}
            isCounting
            end={celebrateScore}
            duration={1.6}
            suffix="分"
            celebrate
          />
          <CountUp
            key={`perfect-${celebrateRound}`}
            isCounting
            end={celebrateScore}
            duration={1.6}
            suffix="分"
            celebrate={{ text: '完美！' }}
          />
          <CountUp
            key={`ding-${celebrateRound}`}
            isCounting
            end={celebrateScore}
            duration={1.6}
            suffix="分"
            celebrate={{ text: '当当！' }}
          />
        </>,
      )}
      <div style={{ marginTop: 12 }}>
        <Button size="small" onClick={replayCelebrate}>
          重播
        </Button>
      </div>

      {label('格式化：千分位 / 小数位 / 前后缀')}
      {row(
        <>
          <CountUp key={`thousand-${formatRound}`} isCounting end={1320} duration={1.5} thousandsSeparator="," />
          <CountUp
            key={`decimal-${formatRound}`}
            isCounting
            end={1320.5}
            duration={1.5}
            decimalPlaces={1}
            thousandsSeparator=","
          />
          <CountUp key={`prefix-${formatRound}`} isCounting end={88} duration={1.5} prefix="¥" />
          <CountUp
            key={`separator-${formatRound}`}
            isCounting
            end={99.9}
            duration={1.5}
            decimalPlaces={1}
            decimalSeparator=","
            suffix="分"
          />
        </>,
      )}
      <div style={{ marginTop: 12 }}>
        <Button size="small" onClick={() => setFormatRound((value) => value + 1)}>
          重播
        </Button>
      </div>

      {label('缓动曲线（同为 2 秒 7890 分）')}
      {row(
        <>
          <CountUp
            key={`linear-${easingRound}`}
            isCounting
            end={7890}
            duration={2}
            easing="linear"
            thousandsSeparator=","
          />
          <CountUp
            key={`cubic-${easingRound}`}
            isCounting
            end={7890}
            duration={2}
            easing="easeOutCubic"
            thousandsSeparator=","
          />
          <CountUp
            key={`expo-${easingRound}`}
            isCounting
            end={7890}
            duration={2}
            easing="easeOutExpo"
            thousandsSeparator=","
          />
        </>,
      )}
      <div style={{ marginTop: 12 }}>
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
              resetRef.current = reset;
              return <span>第 {Math.round(value)} 关</span>;
            }}
          </CountUp>
          <Button size="small" onClick={() => resetRef.current?.(0)}>
            重播本关计数
          </Button>
        </>,
      )}
    </>
  );
}
