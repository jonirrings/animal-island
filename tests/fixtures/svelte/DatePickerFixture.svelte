<script lang="ts">
  import { DatePicker, type DatePickerValue } from '@animal-island/svelte';

  interface Props {
    value?: DatePickerValue;
    defaultValue?: DatePickerValue;
    range?: boolean;
    picker?: 'date' | 'month';
    placeholder?: string;
    disabled?: boolean;
    allowClear?: boolean;
    size?: 'small' | 'middle' | 'large';
    status?: 'error' | 'warning';
    controlled?: boolean;
    open?: boolean;
    showToday?: boolean;
    panelValue?: string;
    ariaLabel?: string;
  }

  let {
    value,
    defaultValue,
    range = false,
    picker = 'date',
    placeholder,
    disabled = false,
    allowClear = false,
    size = 'middle',
    status,
    controlled = false,
    open = false,
    showToday = true,
    panelValue,
    ariaLabel = '选择日期',
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let innerValue = $state<DatePickerValue>(value ?? null);
  // svelte-ignore state_referenced_locally
  let innerOpen = $state(open);
  // 面板月份是受控的：翻月必须回写，否则翻不动。
  // svelte-ignore state_referenced_locally
  let innerPanel = $state<string | undefined>(panelValue);
</script>

<div style="padding: 60px">
  <DatePicker
    value={controlled ? innerValue : undefined}
    {defaultValue}
    {range}
    {picker}
    {placeholder}
    {disabled}
    {allowClear}
    {size}
    {status}
    open={controlled ? innerOpen : undefined}
    onOpenChange={(next) => {
      innerOpen = next;
    }}
    {showToday}
    panelValue={innerPanel}
    onPanelChange={(next) => {
      innerPanel = next;
    }}
    {ariaLabel}
    onChange={(next) => {
      innerValue = next;
      (window as unknown as { __dateValue?: DatePickerValue }).__dateValue = next;
    }}
  />
</div>
