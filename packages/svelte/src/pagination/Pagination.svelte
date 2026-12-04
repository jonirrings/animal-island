<script lang="ts">
  import {
    clampPage,
    digitsOnly,
    fillTemplate,
    paginationItems,
    paginationPageCount,
  } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import type { PaginationProps } from './types.js';

  let {
    total,
    current,
    defaultCurrent = 1,
    pageSize: pageSizeProp,
    defaultPageSize = 10,
    showSizeChanger = false,
    pageSizeOptions,
    showQuickJumper = false,
    showTotal = false,
    disabled = false,
    variant = 'orange',
    onChange,
    onShowSizeChange,
    messages,
    className,
    class: klass,
    ...rest
  }: PaginationProps = $props();

  const text = $derived(useScopedMessages('pagination', messages));

  // 内部状态：仅在非受控（未传对应 prop）时生效。
  // svelte-ignore state_referenced_locally
  let innerPage = $state(defaultCurrent);
  // svelte-ignore state_referenced_locally
  let innerPageSize = $state(defaultPageSize);

  const pageSize = $derived(pageSizeProp ?? innerPageSize);
  const pageCount = $derived(paginationPageCount(total, pageSize));
  const page = $derived(clampPage(current ?? innerPage, pageCount));
  const items = $derived(paginationItems(page, pageCount));
  const sizeOptions = $derived(pageSizeOptions ?? [10, 20, 50, 100]);

  function changePage(next: number) {
    const target = clampPage(next, pageCount);
    if (target === page) return;
    if (current === undefined) innerPage = target;
    onChange?.(target, pageSize);
  }

  function changePageSize(size: number) {
    const nextPageCount = paginationPageCount(total, size);
    const targetPage = clampPage(page, nextPageCount);
    if (pageSizeProp === undefined) innerPageSize = size;
    if (current === undefined) innerPage = targetPage;
    onShowSizeChange?.(targetPage, size);
    if (targetPage !== page || size !== pageSize) onChange?.(targetPage, size);
  }

  // ---------- 每页条数切换器 ----------
  let sizeOpen = $state(false);
  let sizeChangerEl = $state<HTMLDivElement>();

  $effect(() => {
    if (!sizeOpen) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (sizeChangerEl && !sizeChangerEl.contains(event.target as Node)) sizeOpen = false;
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') sizeOpen = false;
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  });

  function selectSize(size: number) {
    sizeOpen = false;
    if (size !== pageSize) changePageSize(size);
  }

  // ---------- 快速跳转 ----------
  let jumperText = $state('');

  function jump() {
    const target = Number.parseInt(jumperText, 10);
    jumperText = '';
    if (!Number.isNaN(target)) changePage(target);
  }

  const rootClass = $derived(
    cx('animal-pagination', `animal-pagination--${variant}`, className, klass),
  );
</script>

<nav
  {...rest}
  data-part="root"
  data-disabled={disabled ? '' : undefined}
  aria-label={text.ariaLabel}
  class={rootClass}
>
  {#if showTotal}
    <span data-part="total" class="animal-pagination__total">
      {fillTemplate(text.total, { total })}
    </span>
  {/if}

  <button
    type="button"
    data-part="prev"
    class="animal-pagination__prev"
    disabled={disabled || page <= 1}
    aria-label={text.prev}
    onclick={() => changePage(page - 1)}
  >
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M15 5l-7 7 7 7"
      />
    </svg>
  </button>

  {#each items as item (item)}
    {#if typeof item === 'number'}
      <button
        type="button"
        data-part="item"
        data-active={item === page ? '' : undefined}
        class="animal-pagination__item"
        disabled={disabled}
        aria-current={item === page ? 'page' : undefined}
        onclick={() => changePage(item)}
      >
        {item}
      </button>
    {:else}
      <span data-part="ellipsis" class="animal-pagination__ellipsis" aria-hidden="true">···</span>
    {/if}
  {/each}

  <button
    type="button"
    data-part="next"
    class="animal-pagination__next"
    disabled={disabled || page >= pageCount}
    aria-label={text.next}
    onclick={() => changePage(page + 1)}
  >
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M9 5l7 7-7 7"
      />
    </svg>
  </button>

  {#if showSizeChanger}
    <div
      bind:this={sizeChangerEl}
      data-part="sizeChanger"
      data-open={sizeOpen ? '' : undefined}
      class="animal-pagination__size-changer"
    >
      <button
        type="button"
        data-part="sizeTrigger"
        class="animal-pagination__size-trigger"
        {disabled}
        aria-haspopup="listbox"
        aria-expanded={sizeOpen ? 'true' : 'false'}
        aria-label={fillTemplate(text.sizeChanger, { size: pageSize })}
        onclick={() => (sizeOpen = !sizeOpen)}
      >
        <span>{fillTemplate(text.sizeOption, { size: pageSize })}</span>
        <span data-part="caret" class="animal-pagination__caret">
          <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M12 16.5L5.5 9h13z" />
          </svg>
        </span>
      </button>

      {#if sizeOpen}
        <ul
          data-part="sizeList"
          class="animal-pagination__size-list"
          role="listbox"
          aria-label={text.sizeList}
        >
          {#each sizeOptions as option (option)}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <li
              data-part="sizeOption"
              data-active={option === pageSize ? '' : undefined}
              class="animal-pagination__size-option"
              role="option"
              aria-selected={option === pageSize ? 'true' : 'false'}
              onclick={() => selectSize(option)}
            >
              {fillTemplate(text.sizeOption, { size: option })}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}

  {#if showQuickJumper}
    <span data-part="jumper" class="animal-pagination__jumper">
      {text.jumpPrefix}
      <input
        data-part="jumperInput"
        class="animal-pagination__jumper-input"
        value={jumperText}
        {disabled}
        inputmode="numeric"
        aria-label={text.jumpTo}
        oninput={(event) => (jumperText = digitsOnly(event.currentTarget.value))}
        onkeydown={(event) => {
          if (event.key === 'Enter') jump();
        }}
        onblur={jump}
      />
      {text.jumpSuffix}
    </span>
  {/if}
</nav>
