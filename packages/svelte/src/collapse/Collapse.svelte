<script lang="ts">
  import {
    emitChange,
    isControlled,
    resolveValue,
    toggleValue,
  } from '@animal-island/core';
  import { FishIcon } from '@animal-island/svelte-icons';

  import { cx } from '../internal/attrs.js';
  import type { CollapseProps } from './types.js';

  let {
    question,
    answer,
    expanded = $bindable(),
    defaultExpanded = false,
    disabled = false,
    onExpandedChange,
    class: klass,
    className,
    style,
    ...rest
  }: CollapseProps = $props();

  const instanceId = $props.id();
  const headerId = `animal-collapse-${instanceId}-header`;
  const panelId = `animal-collapse-${instanceId}-panel`;

  const controlled = $derived(isControlled(expanded));
  // useState 语义：defaultExpanded 只决定初始值，后续变化不再同步。
  // svelte-ignore state_referenced_locally
  let innerExpanded = $state(defaultExpanded);
  const current = $derived(resolveValue(expanded, innerExpanded));

  /**
   * 受控 / 非受控统一走 core 的 resolveValue + emitChange。
   *
   * Svelte 的 bind:expanded 需要写回 prop，但「只传 expanded、不 bind」的受控用法
   * 又不能被本地赋值改变，而运行时无法区分这两种调用方式。这里按最小惊讶原则折中：
   * - 有 onExpandedChange 时只回调，等父级回写 expanded（React 的受控语义）；
   * - 没有 onExpandedChange 时写回 expanded，让 bind:expanded 生效。
   * 非受控仍维护自己的 innerExpanded，回调照常派发。
   */
  function handleToggle(): void {
    if (disabled) return;

    const next = toggleValue(current);

    if (controlled) {
      if (!onExpandedChange) expanded = next;
    } else {
      innerExpanded = next;
      if (!onExpandedChange) expanded = next;
    }

    emitChange(next, onExpandedChange);
  }
</script>

<div
  {...rest}
  class={cx('animal-collapse', className, klass)}
  style={style ?? undefined}
  data-part="root"
  data-state={current ? 'open' : 'closed'}
  data-disabled={disabled ? '' : undefined}
>
  <button
    type="button"
    id={headerId}
    class="animal-collapse__header"
    data-part="header"
    onclick={handleToggle}
    disabled={disabled}
    aria-expanded={current}
    aria-controls={panelId}
  >
    <span class="animal-collapse__icon" data-part="icon" aria-hidden="true">
      {current ? '−' : '+'}
    </span>
    <span class="animal-collapse__title" data-part="title">
      {#if typeof question === 'string'}
        {question}
      {:else}
        {@render question?.()}
      {/if}
    </span>
    <span class="animal-collapse__decoration" data-part="decoration" aria-hidden="true">
      <FishIcon size={20} />
    </span>
  </button>
  <div
    id={panelId}
    class="animal-collapse__panel"
    data-part="panel"
    role="region"
    aria-labelledby={headerId}
  >
    <div class="animal-collapse__content" data-part="content">
      {#if typeof answer === 'string'}
        {answer}
      {:else}
        {@render answer?.()}
      {/if}
    </div>
  </div>
</div>
