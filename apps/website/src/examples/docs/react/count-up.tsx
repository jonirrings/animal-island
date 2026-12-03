/**
 * CountUp 组件的文档示例。
 *
 * 每条示例都可以点「重播」：`reset` 递增 runToken 让动画从头开始。
 */

import { Button, CountUp } from '@animal-island/react';
import { useState } from 'react';
import { label } from './shared';

export default function CountUpExample() {
  const [run, setRun] = useState(0);

  return (
    <>
      {label('基础用法（0 → 1,280，2 秒）')}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <Button size="small" type="primary" onClick={() => setRun((value) => value + 1)}>
          全部重播
        </Button>
      </div>
      <CountUp key={run} end={1_280} isCounting duration={2} thousandsSeparator="," />

      {label('size 尺寸')}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <CountUp key={`s${run}`} end={860} isCounting size="small" />
        <CountUp key={`m${run}`} end={860} isCounting size="middle" />
        <CountUp key={`l${run}`} end={860} isCounting size="large" />
      </div>

      {label('variant=island / prefix / suffix')}
      <CountUp
        key={`i${run}`}
        end={1_234.5}
        isCounting
        decimalPlaces={1}
        thousandsSeparator=","
        prefix="¥"
        suffix="元"
        variant="island"
        bordered
      />

      {label('缓动曲线对比（linear / easeOutCubic / easeOutExpo）')}
      <div style={{ display: 'grid', gap: 10 }}>
        <CountUp key={`e1${run}`} end={1_000} isCounting easing="linear" />
        <CountUp key={`e2${run}`} end={1_000} isCounting easing="easeOutCubic" />
        <CountUp key={`e3${run}`} end={1_000} isCounting easing="easeOutExpo" />
      </div>

      {label('celebrate：结束后弹跳 + 光环 + 星芒')}
      <CountUp
        key={`c${run}`}
        end={9_999}
        isCounting
        duration={1.2}
        thousandsSeparator=","
        celebrate={{ text: '新纪录！' }}
        size="large"
      />

      {label('formatter 完全接管数字渲染')}
      <CountUp
        key={`f${run}`}
        end={72}
        isCounting
        duration={1.5}
        formatter={(value) => `${Math.round(value)}%`}
      />

      {label('children 渲染函数（可拿到 value 与 reset）')}
      <CountUp key={`r${run}`} end={42} isCounting duration={1.2}>
        {({ value, reset }) => (
          <Button size="small" type="dashed" onClick={() => reset()}>
            {Math.round(value)} 分 · 点我重播
          </Button>
        )}
      </CountUp>
    </>
  );
}
