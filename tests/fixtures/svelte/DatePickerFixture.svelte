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
    /** `open` 是否受控；与 `value` 的受控分开判定。 */
    openControlled?: boolean;
    open?: boolean;
    showToday?: boolean;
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
    openControlled = false,
    open = false,
    showToday = true,
    ariaLabel = '选择日期',
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let innerValue = $state<DatePickerValue>(value ?? null);
  // svelte-ignore state_referenced_locally
  let innerOpen = $state(open);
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
    open={openControlled ? innerOpen : undefined}
    onOpenChange={(next) => {
      innerOpen = next;
    }}
    {showToday}
    {ariaLabel}
    onChange={(next) => {
      innerValue = next;
      (window as unknown as { __dateValue?: DatePickerValue }).__dateValue = next;
    }}
  />
</div>
