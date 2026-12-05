/**
 * Radio 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 Radio 页逐段对齐：受控水平、垂直含
 * 禁用项、三档尺寸、3D 按键感与整组禁用。
 */
import { Radio } from '@animal-island/solid';
import { createSignal } from 'solid-js';

import { label } from './shared';

const seasons = [
  { label: '春天', value: 'spring' },
  { label: '夏天', value: 'summer' },
  { label: '秋天', value: 'autumn' },
  { label: '冬天', value: 'winter' },
];

const fruits = [
  { label: '苹果', value: 'apple' },
  { label: '橙子', value: 'orange' },
  { label: '桃子', value: 'peach' },
  { label: '梨子', value: 'pear', disabled: true },
  { label: '樱桃', value: 'cherry' },
];

const times = [
  { label: '早晨', value: 'morning' },
  { label: '中午', value: 'noon' },
  { label: '傍晚', value: 'evening' },
  { label: '深夜', value: 'night' },
];

export default function RadioExample() {
  const [season, setSeason] = createSignal<string | number>('spring');
  const [time, setTime] = createSignal<string | number>('noon');
  const seasonLabel = () => seasons.find((option) => option.value === season())?.label ?? '无';
  const timeLabel = () => times.find((option) => option.value === time())?.label ?? '无';

  return (
    <>
      {label('水平排列（受控）')}
      <Radio options={seasons} value={season()} onChange={setSeason} style={{ gap: '20px' }} />
      <p class="docs-preview__note">已选中：{seasonLabel()}</p>
      {label('垂直排列 + 含禁用选项')}
      <Radio options={fruits} direction="vertical" defaultValue="apple" style={{ gap: '12px' }} />
      {label('小尺寸')}
      <Radio options={times} size="small" defaultValue="morning" />
      {label('中尺寸（默认）')}
      <Radio options={times} size="middle" defaultValue="noon" />
      {label('大尺寸')}
      <Radio options={times} size="large" defaultValue="night" />
      {label('3D 按键感 — 点击体验下压反馈')}
      <Radio options={times} value={time()} onChange={setTime} size="large" />
      <p class="docs-preview__note">已选中：{timeLabel()}</p>
      {label('全部禁用')}
      <Radio options={seasons} defaultValue="winter" disabled />
    </>
  );
}
