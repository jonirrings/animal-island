<script lang="ts">
  import { isControlled } from '@animal-island/core';
  import type { HTMLAttributes } from 'svelte/elements';

  import { cx } from '../internal/attrs.js';
  import type { SwitchProps } from './types.js';

  let {
    checked,
    defaultChecked = false,
    size = 'default',
    disabled = false,
    loading = false,
    checkedChildren,
    unCheckedChildren,
    onChange,
    ariaLabel,
    ariaLabelledby,
    className,
    class: klass,
    ...rest
  }: SwitchProps = $props();

  // useState 语义：defaultChecked 只决定初始值，后续变化不再同步。
  // svelte-ignore state_referenced_locally
  let innerChecked = $state(defaultChecked);
  const isChecked = $derived(isControlled(checked) ? checked : innerChecked);

  /** loading 期间挡掉切换但不禁用按钮，避免焦点在切换中被浏览器丢弃。 */
  function toggle() {
    if (disabled || loading) return;

    const next = !isChecked;
    if (!isControlled(checked)) innerChecked = next;
    onChange?.(next);
  }
</script>

<button
  {...(rest as HTMLAttributes<HTMLButtonElement>)}
  data-part="root"
  data-checked={isChecked ? '' : undefined}
  data-disabled={disabled ? '' : undefined}
  data-loading={loading ? '' : undefined}
  type="button"
  role="switch"
  aria-checked={isChecked}
  aria-busy={loading || undefined}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby}
  disabled={disabled}
  class={cx('animal-switch', `animal-switch--${size}`, className, klass)}
  onclick={toggle}
>
  <span data-part="handle" class="animal-switch__handle">
    {#if loading}
      <span data-part="spinner" class="animal-switch__spinner"></span>
    {/if}
  </span>
  <span data-part="inner" class="animal-switch__inner">
    {#if isChecked}
      {#if typeof checkedChildren === 'string'}
        {checkedChildren}
      {:else}
        {@render checkedChildren?.()}
      {/if}
    {:else}
      {#if typeof unCheckedChildren === 'string'}
        {unCheckedChildren}
      {:else}
        {@render unCheckedChildren?.()}
      {/if}
    {/if}
  </span>
</button>
