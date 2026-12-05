<script lang="ts">
  /**
   * DatePicker 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 DatePicker 页面：受控 / 非受控、自定义格式、
   * 清空 + 禁用日期、三种尺寸、校验状态、禁用、隐藏「今天」、月份粒度，以及两种范围选择。
   * 日期写死为 2026 年 6 月。
   */
  import { DatePicker, type DatePickerValue } from '@animal-island/svelte';

  const field = 'display:flex;flex-direction:column;gap:14px;width:260px';
  const row = 'display:flex;gap:14px;flex-wrap:wrap';

  /** 周末不可选。 */
  const disableWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

  let single = $state<DatePickerValue>('2026-06-15');
  let range = $state<DatePickerValue>(['2026-06-10', '2026-06-20']);
</script>

<p class="docs-demo__label">受控模式 — value 绑定当前值，点「确定」才提交</p>
<div style={field}>
  <DatePicker value={single} onChange={(next) => (single = next)} ariaLabel="选择日期" />
</div>
<p class="docs-preview__note">当前值：{single ? String(single) : '（空）'}</p>

<p class="docs-demo__label">非受控默认值 + 自定义格式</p>
<div style={field}>
  <DatePicker defaultValue="2026-06-15" format="YYYY年MM月DD日" ariaLabel="自定义格式的日期" />
</div>

<p class="docs-demo__label">允许清空 + 禁用日期（周末）</p>
<div style={field}>
  <DatePicker
    defaultValue="2026-06-01"
    allowClear
    disabledDate={disableWeekend}
    ariaLabel="禁用周末的日期"
  />
</div>

<p class="docs-demo__label">三种尺寸 — small / middle / large</p>
<div style={row}>
  <DatePicker size="small" defaultValue="2026-06-15" ariaLabel="小号日期" />
  <DatePicker size="middle" defaultValue="2026-06-15" ariaLabel="中号日期" />
  <DatePicker size="large" defaultValue="2026-06-15" ariaLabel="大号日期" />
</div>

<p class="docs-demo__label">校验状态 — error / warning，只影响触发区描边</p>
<div style={row}>
  <DatePicker status="error" defaultValue="2026-06-15" ariaLabel="错误状态日期" />
  <DatePicker status="warning" defaultValue="2026-06-15" ariaLabel="警告状态日期" />
</div>

<p class="docs-demo__label">禁用状态 — disabled</p>
<div style={field}>
  <DatePicker disabled defaultValue="2026-06-15" ariaLabel="禁用的日期" />
</div>

<p class="docs-demo__label">隐藏「今天」快捷按钮 — showToday=false</p>
<div style={field}>
  <DatePicker showToday={false} ariaLabel="没有今天快捷按钮的日期" />
</div>

<p class="docs-demo__label">月份选择模式 — picker="month"</p>
<div style={field}>
  <DatePicker picker="month" defaultValue="2026-06" ariaLabel="选择月份" />
</div>

<p class="docs-demo__label">范围选择 — 开始日期 ~ 结束日期</p>
<div style={field}>
  <DatePicker range value={range} onChange={(next) => (range = next)} ariaLabel="选择日期范围" />
</div>
<p class="docs-preview__note">
  当前范围：{Array.isArray(range) ? range.join(' ~ ') : '（空）'}
</p>

<p class="docs-demo__label">范围 + 清空 + 禁用周末</p>
<div style={field}>
  <DatePicker
    range
    defaultValue={['2026-06-01', '2026-06-15']}
    allowClear
    disabledDate={disableWeekend}
    ariaLabel="可清空并禁用周末的范围"
  />
</div>
