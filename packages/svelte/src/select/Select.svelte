<script lang="ts">
  import {
    computeDropdownGeometry,
    filterSelectOptions,
    isControlled,
    moveSelectActive,
    resolveSelectActive,
    type DropdownGeometry,
    type SelectOption,
  } from '@animal-island/core';
  import { untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import type { SelectProps } from './types.js';

  let {
    options,
    value,
    defaultValue = '',
    onChange,
    placeholder,
    disabled = false,
    variant = 'default',
    allowClear = false,
    onClear,
    showSearch = false,
    filterOption = true,
    optionFilterProp = 'label',
    onSearch,
    notFoundContent,
    messages,
    ariaLabel,
    ariaLabelledby,
    className,
    class: klass,
    ...rest
  }: SelectProps = $props();

  const locale = useLocale();
  const text = $derived(scopedMessages('select', messages, locale));

  /**
   * 下拉高度的粗估：每项 41px + 上下各 12px 内边距。只用于判断朝哪边展开。
   *
   * 41 取自样式包里选项的实测高度（padding 10 + 10，14px 字号的 normal 行高约 21）。
   * 母版写 44 是因为它自己的行高更高；估计值贴近实际，判档才不会在边界上偏一边。
   */
  const estimateDropdownHeight = (count: number) => count * 41 + 24;

  // svelte-ignore state_referenced_locally
  let innerValue = $state(defaultValue);
  const controlled = $derived(isControlled(value));
  const currentValue = $derived(controlled ? (value as string) : innerValue);

  let open = $state(false);
  let activeKey = $state<string | null>(null);
  let searchValue = $state<string | null>(null);
  let hovered = $state(false);
  let geometry = $state<DropdownGeometry>({ side: 'below', align: 'right' });

  let rootEl = $state<HTMLElement | null>(null);
  let triggerEl = $state<HTMLElement | null>(null);
  let searchEl = $state<HTMLInputElement | null>(null);

  const rawId = $props.id();
  const instanceId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const listboxId = `animal-select-${instanceId}-listbox`;
  const optionId = (key: string) => `animal-select-${instanceId}-option-${key}`;

  const currentLabel = $derived(options.find((option) => option.key === currentValue)?.label);
  const displayText = $derived(currentLabel ?? placeholder ?? text.placeholder);

  const filtered = $derived.by((): readonly SelectOption[] => {
    if (!showSearch || filterOption === false) return options;
    const matcher =
      typeof filterOption === 'function'
        ? filterOption
        : (query: string, option: SelectOption) =>
            option[optionFilterProp].toLowerCase().includes(query.toLowerCase());
    return filterSelectOptions(options, searchValue, matcher);
  });

  const rootClass = $derived(cx('animal-select', variant === 'game' && 'animal-select--game', className, klass));
  const panelState = $derived(open ? 'open' : 'closed');
  const showClear = $derived(allowClear && Boolean(currentValue) && !disabled && hovered);

  function focusTrigger() {
    if (showSearch) searchEl?.focus();
    else triggerEl?.focus();
  }

  function closeDropdown() {
    open = false;
    activeKey = null;
    if (searchValue) onSearch?.('');
    searchValue = null;
  }

  function openDropdown() {
    if (triggerEl) {
      geometry = computeDropdownGeometry({
        trigger: triggerEl.getBoundingClientRect(),
        viewport: { width: window.innerWidth, height: window.innerHeight },
        dropdownHeight: estimateDropdownHeight(options.length),
        variant,
      });
    }
    activeKey = resolveSelectActive(filtered, null, currentValue);
    open = true;
  }

  // 点外部关闭。
  $effect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (rootEl && !rootEl.contains(event.target as Node)) untrack(closeDropdown);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  });

  function handleSelect(key: string) {
    if (!controlled) innerValue = key;
    untrack(() => onChange?.(key));
    closeDropdown();
    focusTrigger();
  }

  function handleClear(event: MouseEvent) {
    event.stopPropagation();
    if (!controlled) innerValue = '';
    onChange?.('');
    onClear?.();
    focusTrigger();
  }

  function handleTriggerClick(event: MouseEvent) {
    if (disabled) return;
    // 点搜索框内部只是为了移动光标，不应该把已展开的下拉收起来。
    if (event.target === searchEl && open) return;
    if (open) closeDropdown();
    else openDropdown();
  }

  function handleSearchInput(event: Event) {
    const next = (event.target as HTMLInputElement).value;
    const label = currentLabel ?? '';
    const editingLabel =
      searchValue === null && Boolean(currentValue) && Boolean(label) && next.startsWith(label);
    const query = editingLabel ? next.slice(label.length) : next;
    searchValue = query;
    onSearch?.(query);
    if (!open) openDropdown();
    activeKey = resolveSelectActive(filtered, null, currentValue);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (disabled) return;
    // 只接管 trigger 与搜索框：清除按钮保留自己的 Enter / Space 行为。
    if (event.target !== triggerEl && event.target !== searchEl) return;

    const { key } = event;

    if (!open) {
      if (key === 'Enter' || key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        openDropdown();
      }
      return;
    }

    if (key === 'Escape') {
      event.preventDefault();
      if (showSearch && searchValue) {
        searchValue = null;
        onSearch?.('');
        return;
      }
      closeDropdown();
      focusTrigger();
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      activeKey = moveSelectActive(filtered, activeKey, 1);
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      activeKey = moveSelectActive(filtered, activeKey, -1);
    } else if (key === 'Home') {
      event.preventDefault();
      activeKey = filtered[0]?.key ?? null;
    } else if (key === 'End') {
      event.preventDefault();
      activeKey = filtered[filtered.length - 1]?.key ?? null;
    } else if (key === 'Enter' || (key === ' ' && !showSearch)) {
      event.preventDefault();
      if (activeKey && filtered.some((option) => option.key === activeKey)) {
        handleSelect(activeKey);
      }
    }
  }
</script>

{#snippet notFoundBody()}
  {#if typeof notFoundContent === 'function'}
    {@render notFoundContent()}
  {:else if notFoundContent != null}
    {notFoundContent}
  {:else}
    {text.notFound}
  {/if}
{/snippet}

<div
  {...rest}
  bind:this={rootEl}
  data-part="root"
  class={rootClass}
  data-state={panelState}
  data-disabled={disabled ? '' : undefined}
  onkeydown={handleKeyDown}
  onmouseenter={() => (hovered = true)}
  onmouseleave={() => (hovered = false)}
>
  <!--
    ARIA 1.2 combobox 模式：键盘事件由这个节点（或其内的搜索框）处理，
    role 在 showSearch 时让给搜索框，因此静态分析看不出它有 role。
  -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex a11y_no_noninteractive_element_interactions a11y_click_events_have_key_events -->
  <div
    bind:this={triggerEl}
    data-part="trigger"
    class="animal-select__trigger"
    role={showSearch ? undefined : 'combobox'}
    tabindex={showSearch || disabled ? undefined : 0}
    aria-disabled={showSearch ? undefined : disabled || undefined}
    aria-haspopup={showSearch ? undefined : 'listbox'}
    aria-expanded={showSearch ? undefined : open}
    aria-controls={showSearch ? undefined : open ? listboxId : undefined}
    aria-activedescendant={!showSearch && open && activeKey ? optionId(activeKey) : undefined}
    aria-label={showSearch ? undefined : ariaLabel}
    aria-labelledby={showSearch ? undefined : ariaLabelledby}
    onclick={handleTriggerClick}
  >
    {#if showSearch}
      <input
        bind:this={searchEl}
        data-part="search"
        class="animal-select__search"
        role="combobox"
        aria-autocomplete="list"
        aria-disabled={disabled || undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open && activeKey ? optionId(activeKey) : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        value={open ? (searchValue ?? currentLabel ?? '') : (currentLabel ?? '')}
        placeholder={displayText}
        {disabled}
        autocomplete="off"
        oninput={handleSearchInput}
      />
    {:else}
      <span
        data-part="value"
        class="animal-select__value"
        data-placeholder={currentLabel ? undefined : ''}
      >
        {displayText}
      </span>
    {/if}

    {#if showClear}
      <button
        type="button"
        data-part="clear"
        class="animal-select__clear"
        aria-label={text.clearAria}
        onclick={handleClear}
        onmousedown={(event) => event.preventDefault()}
      >
        ×
      </button>
    {/if}

    <span data-part="arrow" class="animal-select__arrow" aria-hidden="true">
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path
          d="M3 4.5L6 7.5L9 4.5"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        ></path>
      </svg>
    </span>
  </div>

  {#if open}
    <div
      data-part="dropdown"
      class="animal-select__dropdown"
      data-side={geometry.side}
      data-align={geometry.align}
      role="listbox"
      id={listboxId}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
    >
      {#if filtered.length === 0}
        <div
          data-part="notFound"
          class="animal-select__not-found"
          role="option"
          aria-disabled="true"
          aria-selected="false"
        >
          {@render notFoundBody()}
        </div>
      {:else}
        <!--
          选项不单独进 Tab 序列：焦点留在 trigger / 搜索框上，
          由 aria-activedescendant 指向当前项（ARIA 1.2 listbox 模式）。
        -->
        {#each filtered as option (option.key)}
          <!-- svelte-ignore a11y_interactive_supports_focus -->
          <div
            id={optionId(option.key)}
            data-part="option"
            class="animal-select__option"
            role="option"
            aria-selected={option.key === currentValue}
            data-selected={option.key === currentValue ? '' : undefined}
            data-active={option.key === activeKey ? '' : undefined}
            onclick={() => handleSelect(option.key)}
            onkeydown={(event) => {
              if (event.key === 'Enter') handleSelect(option.key);
            }}
            onmouseenter={() => (activeKey = option.key)}
          >
            <span data-part="optionDot" class="animal-select__option-dot" aria-hidden="true"></span>
            {option.label}
            {#if option.key === currentValue}
              <div data-part="pill" class="animal-select__pill" aria-hidden="true"></div>
            {/if}
          </div>
        {/each}
      {/if}
    </div>
  {/if}
</div>
