<script lang="ts">
  import { isControlled } from '@animal-island/core';
  import { StarIcon } from '@animal-island/svelte-icons';

  import { cx } from '../internal/attrs.js';
  import type { RateProps } from './types.js';

  let {
    value,
    defaultValue = 0,
    count = 5,
    size = 'middle',
    readonly = false,
    allowClear = true,
    onChange,
    className,
    class: klass,
    onmouseleave,
    ...rest
  }: RateProps = $props();

  /** 把任意评分夹取成 [0, count] 的整数：小数就近取整，超出范围直接夹取。 */
  const toStarCount = (next: number, total: number) =>
    Math.min(total, Math.max(0, Math.round(next)));

  // useState 语义：defaultValue 只决定初始值，后续变化不再同步。
  // svelte-ignore state_referenced_locally
  let innerValue = $state(toStarCount(defaultValue, count));
  let hoverValue = $state(0);
  let inputs = $state<Array<HTMLInputElement | null>>([]);

  const checked = $derived(toStarCount(isControlled(value) ? value : innerValue, count));
  const visible = $derived(hoverValue > 0 ? hoverValue : checked);
  const stars = $derived(Array.from({ length: count }, (_, index) => index + 1));

  const rootClass = $derived(
    cx('animal-rate', `animal-rate--${size}`, className, klass),
  );

  function commit(next: number) {
    if (readonly) return;

    const clamped = toStarCount(next, count);
    if (!isControlled(value)) innerValue = clamped;
    onChange?.(clamped);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (readonly) return;

    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      next = Math.min(count, checked + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      next = Math.max(1, checked - 1);
    } else if (event.key === 'Home') {
      next = 1;
    } else if (event.key === 'End') {
      next = count;
    }
    if (next === null) return;

    event.preventDefault();
    // 键盘选择也要收起悬停预览，否则鼠标停在旧星星上会盖住新评分。
    hoverValue = 0;
    commit(next);
    inputs[next - 1]?.focus();
  }

  function handleMouseLeave(event: MouseEvent) {
    hoverValue = 0;
    onmouseleave?.(event as MouseEvent & { currentTarget: EventTarget & HTMLDivElement });
  }
</script>

<!-- svelte-ignore a11y_interactive_supports_focus -- 焦点落在各颗星的 input 上，radiogroup 本身不进入 Tab 序列 -->
<div
  {...rest}
  data-part="root"
  role="radiogroup"
  aria-readonly={readonly || undefined}
  data-readonly={readonly ? '' : undefined}
  class={rootClass}
  onkeydown={handleKeydown}
  onmouseleave={handleMouseLeave}
>
  {#each stars as starValue, index (starValue)}
    <label
      data-part="item"
      data-active={index < visible ? '' : undefined}
      class="animal-rate__item"
      onmouseenter={() => {
        if (!readonly) hoverValue = starValue;
      }}
    >
      <input
        bind:this={inputs[index]}
        data-part="input"
        class="animal-rate__input"
        type="radio"
        checked={checked === starValue}
        disabled={readonly}
        tabindex={!readonly && (checked > 0 ? checked === starValue : index === 0) ? 0 : -1}
        aria-label={`${starValue} 星`}
        onclick={() => {
          if (allowClear && checked === starValue) commit(0);
          else commit(starValue);
        }}
      />
      <span data-part="splash" class="animal-rate__splash" aria-hidden="true"></span>
      <span data-part="star" class="animal-rate__star" aria-hidden="true">
        <StarIcon class="animal-rate__icon" aria-hidden="true" />
      </span>
    </label>
  {/each}
</div>
