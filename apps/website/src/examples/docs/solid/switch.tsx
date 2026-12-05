/**
 * Switch 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Switch：
 * 基础用法（受控 + ON / OFF）→ checkedChildren / unCheckedChildren → size → disabled / loading。
 */
import { Switch } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { label, row } from './shared';

export default function SwitchExample(): JSX.Element {
  const [checked, setChecked] = createSignal(false);

  return (
    <>
      {label('基础用法（受控）')}
      {row(
        <>
          <Switch aria-label="基础开关" checked={checked()} onChange={setChecked} />
          <span style={{ 'font-size': '13px' }}>{checked() ? 'ON' : 'OFF'}</span>
        </>,
      )}
      {label('checkedChildren / unCheckedChildren 自定义文案')}
      {row(
        <>
          <Switch aria-label="带文案（开）" checkedChildren="开" unCheckedChildren="关" defaultChecked />
          <Switch aria-label="带文案（关）" checkedChildren="开" unCheckedChildren="关" />
        </>,
      )}
      {label('size 尺寸（default / small）')}
      {row(
        <>
          <Switch aria-label="默认尺寸" defaultChecked />
          <Switch aria-label="小尺寸" size="small" defaultChecked />
        </>,
      )}
      {label('disabled / loading 状态')}
      {row(
        <>
          <Switch aria-label="禁用" disabled />
          <Switch aria-label="加载中" loading defaultChecked />
        </>,
      )}
    </>
  );
}
