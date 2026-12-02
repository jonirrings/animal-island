<script lang="ts">
  import { DonutIcon } from '@animal-island/svelte-icons';

  import { cx } from '../internal/attrs.js';
  import type { ButtonProps } from './types.js';

  let {
    type = 'default',
    size = 'middle',
    danger = false,
    ghost = false,
    block = false,
    loading = false,
    disabled = false,
    icon,
    htmlType = 'button',
    class: klass,
    className,
    children,
    ...rest
  }: ButtonProps = $props();

  // 契约 button.ts：修饰符顺序固定为 type → size → danger → ghost → block，
  // 使用方 class 永远排在最后。状态只走 data-*，不产生 --loading / is-* 类名。
  const classes = $derived(
    cx(
      'animal-btn',
      `animal-btn--${type}`,
      `animal-btn--${size}`,
      danger && 'animal-btn--danger',
      ghost && 'animal-btn--ghost',
      block && 'animal-btn--block',
      className,
      klass,
    ),
  );
</script>

<button
  {...rest}
  type={htmlType}
  disabled={disabled}
  data-part="root"
  data-loading={loading ? '' : undefined}
  data-disabled={disabled ? '' : undefined}
  class={classes}
>
  {#if loading}
    <span class="animal-btn__icon" data-part="loadingIcon" aria-hidden="true">
      <DonutIcon size={28} class="animal-btn__loading-icon" />
    </span>
  {:else if icon}
    <span class="animal-btn__icon" data-part="icon">
      {#if typeof icon === 'string'}
        {icon}
      {:else}
        {@render icon()}
      {/if}
    </span>
  {/if}
  {#if children}
    <span class="animal-btn__label" data-part="label">
      {#if typeof children === 'string'}
        {children}
      {:else}
        {@render children()}
      {/if}
    </span>
  {/if}
</button>
