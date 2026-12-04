<script lang="ts">
  /**
   * DatePicker 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 DatePicker 页面：单日期、范围双月、
   * 月份粒度、清空与禁用。日期写死为 2026 年 6 月。
   */
  import { DatePicker, type DatePickerValue } from '@animal-island/svelte';

  const field = 'display:flex;flex-direction:column;gap:14px;width:260px';

  let single = $state<DatePickerValue>('2026-06-15');
  let range = $state<DatePickerValue>(['2026-06-10', '2026-06-20']);
</script>

<p class="docs-demo__label">基础用法 — 点日期改待选值，点「确定」才提交</p>
<div style={field}>
  <DatePicker bind:value={single} ariaLabel="选择日期" />
</div>
<p class="docs-preview__note">当前值：{single ? String(single) : '（空）'}</p>

<p class="docs-demo__label">range — 双月面板，点两次选起止</p>
<div style={field}>
  <DatePicker range bind:value={range} ariaLabel="选择日期范围" />
</div>
<p class="docs-preview__note">
  当前范围：{Array.isArray(range) ? range.join(' ~ ') : '（空）'}
</p>

<p class="docs-demo__label">picker="month" — 打开就是月份面板</p>
<div style={field}>
  <DatePicker picker="month" defaultValue="2026-06" ariaLabel="选择月份" />
</div>

<p class="docs-demo__label">allowClear — 有值时显示清除按钮</p>
<div style={field}>
  <DatePicker allowClear defaultValue="2026-06-15" ariaLabel="可清空的日期" />
</div>

<p class="docs-demo__label">size / status — 只影响触发区</p>
<div style={field}>
  <DatePicker size="small" defaultValue="2026-06-15" ariaLabel="小号日期" />
  <DatePicker status="error" defaultValue="2026-06-15" ariaLabel="错误状态日期" />
</div>

<p class="docs-demo__label">disabled</p>
<div style={field}>
  <DatePicker disabled placeholder="不可选" ariaLabel="禁用的日期" />
</div>
