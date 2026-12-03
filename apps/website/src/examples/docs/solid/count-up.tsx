/**
 * CountUp 组件的文档示例。
 *
 * 重播靠 `Show keyed`：when 变化时整棵子树重建，效果与 React 侧换 key 一致。
 */

import { Button, CountUp } from '@animal-island/solid';
import { createSignal, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

export default function CountUpExample(): JSX.Element {
  // 初值从 1 开始：Show 的 when 为 0 时不渲染，keyed 只关心值有没有变
  const [run, setRun] = createSignal(1);

  return (
    <>
      {label('基础用法（0 → 1,280，2 秒）')}
      <div style={{ display: 'flex', gap: '8px', 'margin-bottom': '10px' }}>
        <Button size="small" type="primary" onClick={() => setRun((value) => value + 1)}>
          全部重播
        </Button>
      </div>
      <Show when={run()} keyed>
        <CountUp end={1_280} isCounting duration={2} thousandsSeparator="," />
      </Show>

      {label('size 尺寸')}
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '12px' }}>
        <CountUp end={860} isCounting size="small" />
        <CountUp end={860} isCounting size="middle" />
        <CountUp end={860} isCounting size="large" />
      </div>

      {label('variant=island / prefix / suffix')}
      <CountUp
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
      <div style={{ display: 'grid', gap: '10px' }}>
        <CountUp end={1_000} isCounting easing="linear" />
        <CountUp end={1_000} isCounting easing="easeOutCubic" />
        <CountUp end={1_000} isCounting easing="easeOutExpo" />
      </div>

      {label('celebrate：结束后弹跳 + 光环 + 星芒')}
      <CountUp
        end={9_999}
        isCounting
        duration={1.2}
        thousandsSeparator=","
        celebrate={{ text: '新纪录！' }}
        size="large"
      />

      {label('formatter 完全接管数字渲染')}
      <CountUp end={72} isCounting duration={1.5} formatter={(value) => `${Math.round(value)}%`} />

      {label('children 渲染函数（可拿到 value 与 reset）')}
      <CountUp end={42} isCounting duration={1.2}>
        {({ value, reset }) => (
          <Button size="small" type="dashed" onClick={() => reset()}>
            {Math.round(value)} 分 · 点我重播
          </Button>
        )}
      </CountUp>
    </>
  );
}
