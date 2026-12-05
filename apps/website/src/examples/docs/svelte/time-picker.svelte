<script lang="ts">
  /**
   * TimePicker 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 TimePicker 页面：受控 / 非受控、format 控制列数、
   * 步进、清除、三种尺寸、校验状态、禁用，以及受控展开。
   */
  import { TimePicker } from '@animal-island/svelte';

  const field = 'display:flex;flex-direction:column;gap:14px;width:260px';
  const row = 'display:flex;gap:14px;flex-wrap:wrap';

  let value = $state<string | null>('09:30:00');
  let open = $state(false);
</script>

<p class="docs-demo__label">受控模式 — value 绑定当前值，点「确定」才提交</p>
<div style={field}>
  <TimePicker value={value} onChange={(next) => (value = next)} ariaLabel="选择时间" />
</div>
<p class="docs-preview__note">当前值：{value ?? '（空）'}</p>

<p class="docs-demo__label">非受控默认值 + 自定义格式（不含秒）— format="HH:mm"</p>
<div style={field}>
  <TimePicker defaultValue="14:30:00" format="HH:mm" ariaLabel="选择时分" />
</div>

<p class="docs-demo__label">步进 — minuteStep 15 分钟一档，hourStep 控制小时列</p>
<div style={field}>
  <TimePicker minuteStep={15} defaultValue="09:30:00" ariaLabel="15 分钟一档" />
  <TimePicker hourStep={6} defaultValue="12:00:00" ariaLabel="6 小时一档" />
</div>

<p class="docs-demo__label">允许清空 — allowClear</p>
<div style={field}>
  <TimePicker defaultValue="08:15:00" allowClear ariaLabel="可清除的时间" />
</div>

<p class="docs-demo__label">三种尺寸 — small / middle / large</p>
<div style={row}>
  <TimePicker size="small" defaultValue="07:00:00" ariaLabel="小号时间" />
  <TimePicker size="middle" defaultValue="07:00:00" ariaLabel="中号时间" />
  <TimePicker size="large" defaultValue="07:00:00" ariaLabel="大号时间" />
</div>

<p class="docs-demo__label">校验状态 — error / warning，只影响触发区描边</p>
<div style={row}>
  <TimePicker status="error" defaultValue="10:30:00" ariaLabel="错误状态时间" />
  <TimePicker status="warning" defaultValue="10:30:00" ariaLabel="警告状态时间" />
</div>

<p class="docs-demo__label">禁用状态 — disabled</p>
<div style={field}>
  <TimePicker disabled defaultValue="09:30:00" ariaLabel="禁用的时间" />
</div>

<p class="docs-demo__label">受控展开 — open + onOpenChange</p>
<div style={field}>
  <TimePicker
    {open}
    onOpenChange={(next) => (open = next)}
    defaultValue="18:45:00"
    ariaLabel="受控展开的时间"
  />
</div>
<p class="docs-preview__note">面板当前{open ? '展开' : '收起'}</p>
