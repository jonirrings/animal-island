/**
 * Switch 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 switch 一个组件的形态展示。
 */
import { Switch } from '@animal-island/solid';

import { label, row } from './shared';

export default function SwitchExample() {
  return (
    <>
      {label('基础用法')}
      {row(
        <>
          <Switch aria-label="基础开关" />
          <Switch aria-label="默认打开" defaultChecked />
        </>,
      )}
      {label('size 尺寸（default / small）')}
      {row(
        <>
          <Switch aria-label="默认尺寸" defaultChecked />
          <Switch aria-label="小尺寸" size="small" defaultChecked />
        </>,
      )}
      {label('checkedChildren / unCheckedChildren')}
      <Switch aria-label="带文案" checkedChildren="开" unCheckedChildren="关" defaultChecked />
      {label('disabled / loading')}
      {row(
        <>
          <Switch aria-label="禁用" disabled defaultChecked />
          <Switch aria-label="加载中" loading />
        </>,
      )}
    </>
  );
}
