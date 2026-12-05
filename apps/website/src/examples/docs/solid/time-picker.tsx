/**
 * TimePicker 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 TimePicker 页面：受控 / 非受控、format 控制列数、
 * 步进、清除、三种尺寸、校验状态、禁用，以及受控展开。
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
const row = { display: 'flex', gap: '14px', 'flex-wrap': 'wrap' } as const;

export default function TimePickerExample(): JSX.Element {
  const [value, setValue] = createSignal<string | null>('09:30:00');
  const [open, setOpen] = createSignal(false);

  return (
    <>
      {label('受控模式 — value 绑定当前值，点「确定」才提交')}
      <div style={field}>
        <TimePicker value={value()} onChange={setValue} ariaLabel="选择时间" />
      </div>
      <p class="docs-preview__note">当前值：{value() ?? '（空）'}</p>

      {label('非受控默认值 + 自定义格式（不含秒）— format="HH:mm"')}
      <div style={field}>
        <TimePicker defaultValue="14:30:00" format="HH:mm" ariaLabel="选择时分" />
      </div>

      {label('步进 — minuteStep 15 分钟一档，hourStep 控制小时列')}
      <div style={field}>
        <TimePicker minuteStep={15} defaultValue="09:30:00" ariaLabel="15 分钟一档" />
        <TimePicker hourStep={6} defaultValue="12:00:00" ariaLabel="6 小时一档" />
      </div>

      {label('允许清空 — allowClear')}
      <div style={field}>
        <TimePicker defaultValue="08:15:00" allowClear ariaLabel="可清除的时间" />
      </div>

      {label('三种尺寸 — small / middle / large')}
      <div style={row}>
        <TimePicker size="small" defaultValue="07:00:00" ariaLabel="小号时间" />
        <TimePicker size="middle" defaultValue="07:00:00" ariaLabel="中号时间" />
        <TimePicker size="large" defaultValue="07:00:00" ariaLabel="大号时间" />
      </div>

      {label('校验状态 — error / warning，只影响触发区描边')}
      <div style={row}>
        <TimePicker status="error" defaultValue="10:30:00" ariaLabel="错误状态时间" />
        <TimePicker status="warning" defaultValue="10:30:00" ariaLabel="警告状态时间" />
      </div>

      {label('禁用状态 — disabled')}
      <div style={field}>
        <TimePicker disabled defaultValue="09:30:00" ariaLabel="禁用的时间" />
      </div>

      {label('受控展开 — open + onOpenChange')}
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
