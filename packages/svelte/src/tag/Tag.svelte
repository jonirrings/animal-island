<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import type { TagProps } from './types.js';

  let {
    size = 'medium',
    variant = 'soft',
    color = 'default',
    closable = false,
    disabled = false,
    onClick,
    onClose,
    messages,
    children,
    className,
    class: klass,
    ...rest
  }: TagProps = $props();

  const text = $derived(useScopedMessages('tag', messages));
  const interactive = $derived(Boolean(onClick) && !disabled);

  const rootClass = $derived(
    cx(
      'animal-tag',
      `animal-tag--${size}`,
      `animal-tag--${variant}`,
      color !== 'default' && `animal-tag--color-${color}`,
      className,
      klass,
    ),
  );

  function handleClick(event: MouseEvent) {
    if (disabled) return;
    onClick?.(event);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!interactive) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick?.(event as unknown as MouseEvent);
    }
  }

  function handleClose(event: MouseEvent) {
    event.stopPropagation();
    if (disabled) return;
    onClose?.(event);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -- interactive 时同一元素已有 role="button" -->
<span
  {...rest}
  class={rootClass}
  data-part="root"
  data-disabled={disabled ? '' : undefined}
  data-interactive={interactive ? '' : undefined}
  role={interactive ? 'button' : undefined}
  tabindex={interactive ? 0 : undefined}
  onclick={handleClick}
  onkeydown={handleKeydown}
>
  <span data-part="text" class="animal-tag__text">
    {@render children?.()}
  </span>
  {#if closable}
    <button
      type="button"
      data-part="close"
      class="animal-tag__close"
      aria-label={text.closeAria}
      {disabled}
      onclick={handleClose}
    >
      ×
    </button>
  {/if}
</span>
