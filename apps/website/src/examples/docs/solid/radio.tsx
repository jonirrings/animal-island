/**
 * Radio 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 radio 一个组件的形态展示。
 */
import { Radio } from '@animal-island/solid';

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

export default function RadioExample() {
  return (
    <>
      {label('水平排列（方向键切换）')}
      <Radio options={options} defaultValue="mint" />
      {label('size 尺寸')}
      <Radio options={options} size="small" defaultValue="mint" />
      <Radio options={options} size="middle" defaultValue="peach" />
      <Radio options={options} size="large" defaultValue="coral" />
      {label('direction=vertical')}
      <Radio options={options} direction="vertical" defaultValue="peach" />
      {label('选项级禁用 / 组级禁用')}
      {row(
        <>
          <Radio options={withDisabled} defaultValue="a" />
          <Radio options={options} disabled defaultValue="mint" />
        </>,
      )}
    </>
  );
}
