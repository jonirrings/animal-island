/**
 * DatePicker 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 DatePicker 页面：单日期、范围双月、
 * 月份粒度、清空与禁用。日期写死为 2026 年 6 月。
 */

import { DatePicker, type DatePickerValue } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const field = {
  display: 'flex',
  'flex-direction': 'column',
  gap: '14px',
  width: '260px',
} as const;

export default function DatePickerExample(): JSX.Element {
  const [single, setSingle] = createSignal<DatePickerValue>('2026-06-15');
  const [range, setRange] = createSignal<DatePickerValue>(['2026-06-10', '2026-06-20']);

  return (
    <>
      {label('基础用法 — 点日期改待选值，点「确定」才提交')}
      <div style={field}>
        <DatePicker value={single()} onChange={setSingle} ariaLabel="选择日期" />
      </div>
      <p class="docs-preview__note">当前值：{single() ? String(single()) : '（空）'}</p>

      {label('range — 双月面板，点两次选起止')}
      <div style={field}>
        <DatePicker range value={range()} onChange={setRange} ariaLabel="选择日期范围" />
      </div>
      <p class="docs-preview__note">
        当前范围：
        {(() => {
          const value = range();
          return Array.isArray(value) ? value.join(' ~ ') : '（空）';
        })()}
      </p>

      {label('picker="month" — 打开就是月份面板')}
      <div style={field}>
        <DatePicker picker="month" defaultValue="2026-06" ariaLabel="选择月份" />
      </div>

      {label('allowClear — 有值时显示清除按钮')}
      <div style={field}>
        <DatePicker allowClear defaultValue="2026-06-15" ariaLabel="可清空的日期" />
      </div>

      {label('size / status — 只影响触发区')}
      <div style={field}>
        <DatePicker size="small" defaultValue="2026-06-15" ariaLabel="小号日期" />
        <DatePicker status="error" defaultValue="2026-06-15" ariaLabel="错误状态日期" />
      </div>

      {label('disabled')}
      <div style={field}>
        <DatePicker disabled placeholder="不可选" ariaLabel="禁用的日期" />
      </div>
    </>
  );
}
