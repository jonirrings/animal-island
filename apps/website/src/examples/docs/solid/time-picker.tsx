/**
 * TimePicker 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 TimePicker 页面：默认三列、format 控制两列、
 * 步进、清除、校验状态与尺寸。
 */

import { TimePicker } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const field = {
  display: 'flex',
  'flex-direction': 'column',
  gap: '14px',
  width: '260px',
} as const;

export default function TimePickerExample(): JSX.Element {
  const [open, setOpen] = createSignal(false);

  return (
    <>
      {label('基础用法 — 时 / 分 / 秒三列，此刻与确定')}
      <div style={field}>
        <TimePicker defaultValue="09:30:00" ariaLabel="选择时间" />
      </div>

      {label('format="HH:mm" — 只显示两列，面板同步收窄')}
      <div style={field}>
        <TimePicker format="HH:mm" placeholder="选个时刻" ariaLabel="选择时分" />
      </div>

      {label('步进 — hourStep / minuteStep')}
      <div style={field}>
        <TimePicker hourStep={6} minuteStep={15} defaultValue="12:00:00" ariaLabel="步进选择" />
      </div>

      {label('allowClear — 有值时显示清除按钮')}
      <div style={field}>
        <TimePicker defaultValue="08:15:00" allowClear ariaLabel="可清除的时间" />
      </div>

      {label('size / status — 只影响触发区')}
      <div style={field}>
        <TimePicker size="small" defaultValue="07:00:00" ariaLabel="小号时间" />
        <TimePicker status="error" defaultValue="10:30:00" ariaLabel="错误状态时间" />
        <TimePicker status="warning" defaultValue="10:30:00" ariaLabel="警告状态时间" />
      </div>

      {label('受控展开 open + onOpenChange')}
      <div style={field}>
        <TimePicker
          open={open()}
          onOpenChange={setOpen}
          defaultValue="18:45:00"
          ariaLabel="受控展开的时间"
        />
      </div>
      <p class="docs-preview__note">面板当前{open() ? '展开' : '收起'}</p>
    </>
  );
}
