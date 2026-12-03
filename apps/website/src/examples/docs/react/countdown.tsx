/**
 * Countdown 组件的文档示例。
 *
 * 结束时间在挂载时算一次（示例块是客户端加载的），因此每条示例的剩余时间稳定。
 */

import { Countdown } from '@animal-island/react';
import { useState } from 'react';
import { label } from './shared';

export default function CountdownExample() {
  // 挂载时取一次基准：value 若每次渲染都重算，计时器会被反复重启。
  const [base] = useState(() => Date.now());

  return (
    <>
      {label('基础用法（默认 HH:mm:ss）')}
      <Countdown value={base + 3_600_000 * 2} />

      {label('size 尺寸')}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Countdown value={base + 3_725_000} size="small" />
        <Countdown value={base + 3_725_000} size="middle" />
        <Countdown value={base + 3_725_000} size="large" />
      </div>

      {label('variant=island / prefix')}
      <Countdown value={base + 62_000} variant="island" prefix="限时" />

      {label('format 支持 DD 与字面量')}
      <Countdown value={base + (86_400 + 3_600 + 65) * 1_000} format="DD 天 HH:mm:ss" />

      {label('bordered 数字块带边框')}
      <Countdown value={base + 90_000} bordered />

      {label('reminder：60 秒转橙、10 秒转红')}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Countdown value={base + 45_000} reminder bordered />
        <Countdown value={base + 8_000} reminder bordered />
      </div>

      {label('reminder 自定义规则（20 秒紫色）')}
      <Countdown
        value={base + 15_000}
        reminder={[{ seconds: 20, color: '#b77dee' }]}
        bordered
      />

      {label('shake：最后 10 秒抖动，3 秒转急促')}
      <Countdown value={base + 7_000} shake bordered />

      {label('归零后停表（8 秒后归零）')}
      <Countdown
        value={base + 8_000}
        size="large"
        reminder
        shake
        bordered
        onFinish={() => {
          (window as unknown as { __demoFinished?: boolean }).__demoFinished = true;
        }}
      />
    </>
  );
}
