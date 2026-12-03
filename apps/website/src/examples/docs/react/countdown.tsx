/**
 * Countdown 组件的文档示例。
 *
 * 结束时间在挂载时算一次（示例块是客户端加载的），因此每条示例的剩余时间稳定。
 */

import { Button, Countdown } from '@animal-island/react';
import { useState } from 'react';
import { label } from './shared';

export default function CountdownExample() {
  // 基准时间只在挂载与点「重新计时」时更新：value 若每次渲染都重算，
  // 计时器会被反复重启（每次都从零开始，永远读不到真实倒数）。
  const [base, setBase] = useState(() => Date.now());
  const [shortDeadline, setShortDeadline] = useState(() => Date.now() + 8_000);
  const [finished, setFinished] = useState(false);

  const restartShort = () => {
    setFinished(false);
    setShortDeadline(Date.now() + 10_000);
  };

  return (
    <>
      {label('基础用法（默认 HH:mm:ss）')}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <Button size="small" type="primary" onClick={() => setBase(Date.now())}>
          重新计时
        </Button>
      </div>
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

      {label('onFinish 回调（归零后停表）')}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <Button size="small" onClick={restartShort}>
          再来 10 秒
        </Button>
      </div>
      <Countdown
        value={shortDeadline}
        prefix={finished ? '已结束' : '商店关门还有'}
        size="large"
        reminder
        shake
        bordered
        onFinish={() => setFinished(true)}
      />
    </>
  );
}
