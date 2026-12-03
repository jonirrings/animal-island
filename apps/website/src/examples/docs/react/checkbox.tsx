/**
 * Checkbox 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 checkbox 一个组件的形态展示。
 */
import { Checkbox } from '@animal-island/react';

import { label, row } from './shared';

const options = [
  { label: '薄荷岛', value: 'mint' },
  { label: '蜜桃岛', value: 'peach' },
  { label: '珊瑚岛', value: 'coral' },
];

const withDisabled = [
  { label: '可选', value: 'a' },
  { label: '禁用项', value: 'b', disabled: true },
  { label: '可选', value: 'c' },
];

export default function CheckboxExample() {
  return (
    <>
      {label('基础用法（受控）')}
      <Checkbox options={options} value={['mint']} />
      {label('size 尺寸')}
      <Checkbox options={options} size="small" defaultValue={['mint']} />
      <Checkbox options={options} size="middle" defaultValue={['mint', 'peach']} />
      <Checkbox options={options} size="large" defaultValue={['coral']} />
      {label('direction=vertical')}
      <Checkbox options={options} direction="vertical" defaultValue={['mint']} />
      {label('选项级禁用 / 组级禁用')}
      {row(
        <>
          <Checkbox options={withDisabled} defaultValue={['a']} />
          <Checkbox options={options} disabled />
        </>,
      )}
    </>
  );
}
