<script lang="ts">
  import { isControlled } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import type { RadioOption, RadioProps } from './types.js';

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
  }: RadioProps = $props();

  const instanceId = $props.id();
  const inputId = (index: number) => `animal-radio-${instanceId}-${index}`;
  const groupName = `animal-radio-${instanceId}`;

  // useState 语义：defaultValue 只决定初始值，后续变化不再同步。
  // svelte-ignore state_referenced_locally
  let innerValue = $state<string | number | undefined>(defaultValue);
  const checked = $derived(isControlled(value) ? value : innerValue);
  let inputs = $state<Array<HTMLInputElement | null>>([]);

  const items = $derived(
    options.map((option, index) => ({
      option,
      index,
      checked: checked === option.value,
      disabled: disabled || option.disabled === true,
    })),
  );

  /**
   * roving tabindex：整组只有一个 radio 在 Tab 序列里。
   *
   * 契约「未选中时是第一项」按「没有选项匹配当前值」理解：`value` 为空串或
   * 命中不到的旧值时同样没有选中项，此时回落第一个可用项（与原生 radio 一致）。
   * 命中的选项被禁用时也回落，避免整组失去 Tab 停靠点。
   */
  const tabStopIndex = $derived.by(() => {
    const matched = items.findIndex((item) => item.checked);
    if (matched !== -1 && !items[matched]?.disabled) return matched;
    return items.findIndex((item) => !item.disabled);
  });

  const rootClass = $derived(
    cx(
      'animal-radio',
      `animal-radio--${size}`,
      direction === 'vertical' && 'animal-radio--vertical',
      className,
      klass,
    ),
  );

  function commit(option: RadioOption) {
    if (disabled || option.disabled === true) return;
    if (!isControlled(value)) innerValue = option.value;
    onChange?.(option.value);
  }

  /** 方向键在「未禁用」的选项之间移动并立即选中，两端循环。 */
  function move(from: number, step: 1 | -1) {
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) return;

    const current = enabled.findIndex((item) => item.index === from);
    const nextIndex = current === -1 ? 0 : (current + step + enabled.length) % enabled.length;
    const target = enabled[nextIndex];
    if (!target) return;

    commit(target.option);
    inputs[target.index]?.focus();
  }

  function handleKeydown(event: KeyboardEvent, index: number) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      move(index, 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(index, -1);
    }
  }
</script>

<div {...rest} data-part="root" role="radiogroup" class={rootClass}>
  {#each items as item (item.option.value)}
    <label
      data-part="item"
      data-checked={item.checked ? '' : undefined}
      data-disabled={item.disabled ? '' : undefined}
      class="animal-radio__item"
      for={inputId(item.index)}
    >
      <input
        bind:this={inputs[item.index]}
        id={inputId(item.index)}
        data-part="input"
        class="animal-radio__input"
        type="radio"
        name={groupName}
        checked={item.checked}
        disabled={item.disabled}
        tabindex={!item.disabled && item.index === tabStopIndex ? 0 : -1}
        onchange={() => commit(item.option)}
        onkeydown={(event) => handleKeydown(event, item.index)}
      />
      <span data-part="dot" class="animal-radio__dot" aria-hidden="true"></span>
      <span data-part="label" class="animal-radio__label">
        {#if typeof item.option.label === 'string'}
          {item.option.label}
        {:else}
          {@render item.option.label()}
        {/if}
      </span>
    </label>
  {/each}
</div>
