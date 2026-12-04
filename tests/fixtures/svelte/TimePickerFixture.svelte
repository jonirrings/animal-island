<script lang="ts">
  import { TimePicker } from '@animal-island/svelte';

  interface Props {
    value?: string | null;
    defaultValue?: string | null;
    placeholder?: string;
    disabled?: boolean;
    allowClear?: boolean;
    size?: 'small' | 'middle' | 'large';
    status?: 'error' | 'warning';
    format?: string;
    hourStep?: number;
    minuteStep?: number;
    secondStep?: number;
    controlled?: boolean;
    open?: boolean;
    ariaLabel?: string;
  }

  let {
    value,
    defaultValue,
    placeholder,
    disabled = false,
    allowClear = false,
    size = 'middle',
    status,
    format = 'HH:mm:ss',
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    controlled = false,
    open = false,
    ariaLabel = '选择时间',
  }: Props = $props();

  let innerOpen = $state(open);
</script>

<div style="padding: 60px">
  <TimePicker
    {value}
    {defaultValue}
    {placeholder}
    {disabled}
    {allowClear}
    {size}
    {status}
    {format}
    {hourStep}
    {minuteStep}
    {secondStep}
    open={controlled ? innerOpen : undefined}
    onOpenChange={(next) => {
      innerOpen = next;
    }}
    {ariaLabel}
    onChange={(next) => {
      (window as unknown as { __timeValue?: string | null }).__timeValue = next;
    }}
  />
</div>
