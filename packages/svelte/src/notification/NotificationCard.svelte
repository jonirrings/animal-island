<script lang="ts">
  import { NOTIFICATION_ICONS, type NotificationItem } from '@animal-island/core';

  import type { NotificationNode } from './types.js';

  interface Props {
    item: NotificationItem<NotificationNode>;
    closeAria: string;
    onDismiss: (key: string) => void;
  }

  let { item, closeAria, onDismiss }: Props = $props();

  const clickable = $derived(Boolean(item.onClick));
  const shapes = $derived(NOTIFICATION_ICONS[item.type]);

  const rootClass = $derived(
    [
      'animal-notification',
      `animal-notification--${item.type}`,
      `animal-notification--${item.placement}`,
      item.className,
    ]
      .filter(Boolean)
      .join(' '),
  );

  function handleKeyDown(event: KeyboardEvent) {
    if (!clickable) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    item.onClick?.();
  }

  function handleClose(event: MouseEvent) {
    event.stopPropagation();
    onDismiss(item.key);
  }
</script>

{#snippet node(value: NotificationNode | undefined)}
  {#if typeof value === 'function'}
    {@render value()}
  {:else if value != null}
    {value}
  {/if}
{/snippet}

<!--
  role 与 tabindex 走属性展开：可点击时是 button + tabindex=0，
  否则是无焦点的 alert / status。静态分析看到的是 div + 这两个动态属性，
  无法判断交互性，因此整组交给展开。
-->
<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div
  data-part="root"
  class={rootClass}
  style={item.style as string | undefined}
  data-leaving={item.leaving ? '' : undefined}
  data-clickable={clickable ? '' : undefined}
  {...clickable
    ? { role: 'button', tabindex: 0 }
    : { role: item.type === 'error' ? 'alert' : 'status' }}
  aria-live={item.type === 'error' ? 'assertive' : 'polite'}
  aria-atomic="true"
  onclick={() => item.onClick?.()}
  onkeydown={handleKeyDown}
>
  <div data-part="icon" class="animal-notification__icon" aria-hidden="true">
    {#if item.icon != null}
      {@render node(item.icon)}
    {:else}
      <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
        {#each shapes as shape, index (index)}
          {#if shape.kind === 'circle'}
            <circle cx={shape.cx} cy={shape.cy} r={shape.r} fill={shape.fill}></circle>
          {:else}
            <path
              d={shape.d}
              fill={shape.fill}
              stroke={shape.stroke}
              stroke-width={shape.strokeWidth}
              stroke-linecap={shape.strokeLinecap}
              stroke-linejoin={shape.strokeLinejoin}
            ></path>
          {/if}
        {/each}
      </svg>
    {/if}
  </div>

  <div data-part="body" class="animal-notification__body">
    <div data-part="title" class="animal-notification__title">
      {@render node(item.message)}
    </div>
    {#if item.description != null}
      <div data-part="description" class="animal-notification__description">
        {@render node(item.description)}
      </div>
    {/if}
  </div>

  {#if item.btn != null}
    <div data-part="actions" class="animal-notification__actions">
      {@render node(item.btn)}
    </div>
  {/if}

  <button
    type="button"
    data-part="close"
    class="animal-notification__close"
    aria-label={closeAria}
    onclick={handleClose}
  >
    {#if item.closeIcon != null}
      {@render node(item.closeIcon)}
    {:else}
      <span aria-hidden="true">×</span>
    {/if}
  </button>
</div>
