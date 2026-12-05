/**
 * Checkbox 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 Checkbox 页逐段对齐：受控水平、
 * 垂直含禁用项、三档尺寸与整组禁用。
 */
import { Checkbox } from '@animal-island/solid';
import { createSignal } from 'solid-js';

import { label } from './shared';

const islands = [
  { label: '薄荷岛', value: 'mint' },
  { label: '蜜桃岛', value: 'peach' },
  { label: '珊瑚岛', value: 'coral' },
  { label: '月光岛', value: 'moon' },
];

const critters = [
  { label: '蝴蝶', value: 'butterfly' },
  { label: '鲈鱼', value: 'bass' },
  { label: '螃蟹', value: 'crab', disabled: true },
  { label: '毛毛虫', value: 'caterpillar' },
];

export default function CheckboxExample() {
  const [selected, setSelected] = createSignal<Array<string | number>>(['mint', 'coral']);
  const selectedLabels = () =>
    islands
      .filter((option) => selected().includes(option.value))
      .map((option) => option.label)
      .join('、') || '无';

  return (
    <>
      {label('默认水平排列（受控）')}
      <Checkbox options={islands} value={selected()} onChange={setSelected} style={{ gap: '20px' }} />
      <p class="docs-preview__note">已选中：{selectedLabels()}</p>
      {label('垂直排列 + 含禁用选项')}
      <Checkbox options={critters} direction="vertical" defaultValue={['butterfly']} style={{ gap: '12px' }} />
      {label('小尺寸')}
      <Checkbox options={islands} size="small" defaultValue={['mint']} />
      {label('中尺寸（默认）')}
      <Checkbox options={islands} size="middle" defaultValue={['peach']} />
      {label('大尺寸')}
      <Checkbox options={islands} size="large" defaultValue={['coral']} />
      {label('全部禁用')}
      <Checkbox options={islands} defaultValue={['mint', 'coral']} disabled />
    </>
  );
}
