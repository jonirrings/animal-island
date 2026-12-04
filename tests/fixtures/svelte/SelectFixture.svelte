<script lang="ts">
  import { Select } from '@animal-island/svelte';

  interface Props {
    options: { key: string; label: string }[];
    defaultValue?: string;
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    variant?: 'default' | 'game';
    allowClear?: boolean;
    showSearch?: boolean;
    filterOption?: boolean;
    notFoundContent?: string;
    ariaLabel?: string;
  }

  let {
    options,
    defaultValue,
    value,
    placeholder,
    disabled = false,
    variant = 'default',
    allowClear = false,
    showSearch = false,
    filterOption = true,
    notFoundContent,
    ariaLabel = '岛屿选择',
  }: Props = $props();

  let changed = $state('');
</script>

<div style="padding: 60px">
  <Select
    {options}
    {defaultValue}
    {value}
    {placeholder}
    {disabled}
    {variant}
    {allowClear}
    {showSearch}
    {filterOption}
    {notFoundContent}
    {ariaLabel}
    onChange={(key) => {
      changed = key;
      (window as unknown as { __selectValue?: string }).__selectValue = key;
    }}
  />
</div>

<span data-testid="selected">{changed}</span>
