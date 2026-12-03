<script lang="ts">
  import { isControlled } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import type { CheckboxOption, CheckboxProps } from './types.js';

  let {
    value,
    defaultValue,
    options,
    size = 'middle',
    disabled = false,
    direction = 'horizontal',
    onChange,
    className,
    class: klass,
    ...rest
  }: CheckboxProps = $props();

  const instanceId = $props.id();
  const inputId = (index: number) => `animal-checkbox-${instanceId}-${index}`;

  // useState 语义：defaultValue 只决定初始值，后续变化不再同步。
  // svelte-ignore state_referenced_locally
  let innerValue = $state<Array<string | number>>(defaultValue ?? []);
  const checked = $derived(isControlled(value) ? value : innerValue);

  const items = $derived(
    options.map((option, index) => ({
      option,
      index,
      checked: checked.includes(option.value),
      disabled: disabled || option.disabled === true,
    })),
  );

  const rootClass = $derived(
    cx(
      'animal-checkbox',
      `animal-checkbox--${size}`,
      direction === 'vertical' && 'animal-checkbox--vertical',
      className,
      klass,
    ),
  );

  function toggle(option: CheckboxOption) {
    if (disabled || option.disabled === true) return;

    const next = checked.includes(option.value)
      ? checked.filter((item) => item !== option.value)
      : [...checked, option.value];

    if (!isControlled(value)) innerValue = next;
    onChange?.(next);
  }
</script>

<div {...rest} data-part="root" role="group" class={rootClass}>
  {#each items as item (item.option.value)}
    <label
      data-part="item"
      data-checked={item.checked ? '' : undefined}
      data-disabled={item.disabled ? '' : undefined}
      class="animal-checkbox__item"
      for={inputId(item.index)}
    >
      <span data-part="box" class="animal-checkbox__box">
        <input
          id={inputId(item.index)}
          data-part="input"
          class="animal-checkbox__input"
          type="checkbox"
          checked={item.checked}
          disabled={item.disabled}
          onchange={() => toggle(item.option)}
        />
        <svg
          data-part="mark"
          class="animal-checkbox__mark"
          aria-hidden="true"
          viewBox="0 0 15 14"
          fill="none"
        >
          <path d="M2 8.36364L6.23077 12L13 2" />
        </svg>
      </span>
      <span data-part="label" class="animal-checkbox__label">
        {#if typeof item.option.label === 'string'}
          {item.option.label}
        {:else}
          {@render item.option.label()}
        {/if}
      </span>
    </label>
  {/each}
</div>
