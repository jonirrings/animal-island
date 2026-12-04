import {
  computeDropdownGeometry,
  filterSelectOptions,
  isControlled,
  moveSelectActive,
  resolveSelectActive,
  type DropdownGeometry,
  type SelectOption,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { createEffect, createMemo, createSignal, For, omit, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export type { SelectOption };
export type SelectVariant = 'default' | 'game';

export interface SelectProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'onChange' | 'defaultValue'> {
  /** 选项列表 */
  options: SelectOption[];
  /** 当前值（受控） */
  value?: string;
  /** 非受控的初始值 */
  defaultValue?: string;
  /** 值变化回调 */
  onChange?: (key: string) => void;
  /** 未选中时的提示文案；缺省取 messages.placeholder */
  placeholder?: string;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** default 正下方展开；game 贴触发区侧边弹出 */
  variant?: SelectVariant;
  /** 悬停时显示清除按钮 */
  allowClear?: boolean;
  /** 点击清除时触发 */
  onClear?: () => void;
  /** 触发区变成输入框，输入即过滤 */
  showSearch?: boolean;
  /** 过滤规则 */
  filterOption?: boolean | ((inputValue: string, option: SelectOption) => boolean);
  /** filterOption 为 true 时参与匹配的字段 */
  optionFilterProp?: 'key' | 'label';
  /** 搜索词变化 */
  onSearch?: (value: string) => void;
  /** 无匹配时的内容；缺省取 messages.notFound */
  notFoundContent?: JSX.Element;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['select']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * 下拉高度的粗估：每项 41px + 上下各 12px 内边距。只用于判断朝哪边展开。
 *
 * 41 取自样式包里选项的实测高度（padding 10 + 10，14px 字号的 normal 行高约 21）。
 * 母版写 44 是因为它自己的行高更高；估计值贴近实际，判档才不会在边界上偏一边。
 */
const estimateDropdownHeight = (count: number) => count * 41 + 24;

/**
 * Select —— L2（tools/contracts/contracts/select.ts）。
 *
 * 过滤、高亮移动与浮层方向来自 core；这里只负责事件绑定与渲染。
 */
export function Select(props: SelectProps): JSX.Element {
  const rest = omit(
    props,
    'options',
    'value',
    'defaultValue',
    'onChange',
    'placeholder',
    'disabled',
    'variant',
    'allowClear',
    'onClear',
    'showSearch',
    'filterOption',
    'optionFilterProp',
    'onSearch',
    'notFoundContent',
    'messages',
    'ariaLabel',
    'ariaLabelledby',
    'class',
  );

  const text = useScopedMessages('select', props.messages);

  const [innerValue, setInnerValue] = createSignal(props.defaultValue ?? '');
  const controlled = createMemo(() => isControlled(props.value));
  const currentValue = () => (controlled() ? (props.value as string) : innerValue());

  const [open, setOpen] = createSignal(false);
  const [activeKey, setActiveKey] = createSignal<string | null>(null);
  const [searchValue, setSearchValue] = createSignal<string | null>(null);
  const [hovered, setHovered] = createSignal(false);
  const [geometry, setGeometry] = createSignal<DropdownGeometry>({ side: 'below', align: 'right' });

  let rootEl: HTMLDivElement | undefined;
  let triggerEl: HTMLDivElement | undefined;
  let searchEl: HTMLInputElement | undefined;
  let nextId = 0;
  const uid = () => `animal-select-${(nextId += 1)}`;

  // 实例 id 只需要一个，创建时取一次。
  const instanceId = uid().replace(/[^a-zA-Z0-9_-]/g, '');
  const listboxId = `${instanceId}-listbox`;
  const optionId = (key: string) => `${instanceId}-option-${key}`;

  const currentLabel = createMemo(
    () => props.options.find((option) => option.key === currentValue())?.label,
  );
  const displayText = () =>
    currentLabel() ?? props.placeholder ?? text().placeholder;

  const filtered = createMemo<readonly SelectOption[]>(() => {
    if (!props.showSearch || props.filterOption === false) return props.options;
    const matcher =
      typeof props.filterOption === 'function'
        ? props.filterOption
        : (query: string, option: SelectOption) =>
            option[props.optionFilterProp ?? 'label'].toLowerCase().includes(query.toLowerCase());
    return filterSelectOptions(props.options, searchValue(), matcher);
  });

  const focusTrigger = () => {
    if (props.showSearch) searchEl?.focus();
    else triggerEl?.focus();
  };

  const closeDropdown = () => {
    setOpen(false);
    setActiveKey(null);
    if (searchValue()) props.onSearch?.('');
    setSearchValue(null);
  };

  const openDropdown = () => {
    if (triggerEl) {
      setGeometry(
        computeDropdownGeometry({
          trigger: triggerEl.getBoundingClientRect(),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          dropdownHeight: estimateDropdownHeight(props.options.length),
          variant: props.variant ?? 'default',
        }),
      );
    }
    setActiveKey(resolveSelectActive(filtered(), null, currentValue()));
    setOpen(true);
  };

  // 点外部关闭。
  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return undefined;
      const handlePointerDown = (event: MouseEvent) => {
        if (rootEl && !rootEl.contains(event.target as Node)) closeDropdown();
      };
      document.addEventListener('mousedown', handlePointerDown);
      return () => document.removeEventListener('mousedown', handlePointerDown);
    },
  );

  const handleSelect = (key: string) => {
    if (!controlled()) setInnerValue(key);
    props.onChange?.(key);
    closeDropdown();
    focusTrigger();
  };

  const handleClear = (event: MouseEvent) => {
    event.stopPropagation();
    if (!controlled()) setInnerValue('');
    props.onChange?.('');
    props.onClear?.();
    focusTrigger();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (props.disabled) return;
    if (event.target !== triggerEl && event.target !== searchEl) return;

    const { key } = event;

    if (!open()) {
      if (key === 'Enter' || key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        openDropdown();
      }
      return;
    }

    if (key === 'Escape') {
      event.preventDefault();
      if (props.showSearch && searchValue()) {
        setSearchValue(null);
        props.onSearch?.('');
        return;
      }
      closeDropdown();
      focusTrigger();
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      setActiveKey(moveSelectActive(filtered(), activeKey(), 1));
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      setActiveKey(moveSelectActive(filtered(), activeKey(), -1));
    } else if (key === 'Home') {
      event.preventDefault();
      setActiveKey(filtered()[0]?.key ?? null);
    } else if (key === 'End') {
      event.preventDefault();
      setActiveKey(filtered()[filtered().length - 1]?.key ?? null);
    } else if (key === 'Enter' || (key === ' ' && !props.showSearch)) {
      event.preventDefault();
      const target = activeKey();
      if (target && filtered().some((option) => option.key === target)) handleSelect(target);
    }
  };

  const handleSearchInput = (event: Event) => {
    const next = (event.target as HTMLInputElement).value;
    const label = currentLabel() ?? '';
    const editingLabel =
      searchValue() === null && Boolean(currentValue()) && Boolean(label) && next.startsWith(label);
    const query = editingLabel ? next.slice(label.length) : next;
    setSearchValue(query);
    props.onSearch?.(query);
    if (!open()) openDropdown();
    setActiveKey(resolveSelectActive(filtered(), null, currentValue()));
  };

  const status = () => (open() ? 'open' : 'closed');
  const showClear = () =>
    Boolean(props.allowClear) && Boolean(currentValue()) && !props.disabled && hovered();

  const comboboxA11y = () => ({
    'aria-haspopup': 'listbox' as const,
    // Solid 的 aria-* 类型只接受 'true' / 'false' 字符串。
    'aria-expanded': open() ? ('true' as const) : ('false' as const),
    'aria-controls': open() ? listboxId : undefined,
    'aria-activedescendant': open() && activeKey() ? optionId(activeKey() as string) : undefined,
    'aria-label': props.ariaLabel,
    'aria-labelledby': props.ariaLabelledby,
  });

  return (
    <div
      {...rest}
      ref={(element) => {
        rootEl = element;
      }}
      data-part="root"
      class={['animal-select', (props.variant ?? 'default') === 'game' && 'animal-select--game', props.class]
        .filter(Boolean)
        .join(' ')}
      data-state={status()}
      data-disabled={props.disabled ? '' : undefined}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        ref={(element) => {
          triggerEl = element;
        }}
        data-part="trigger"
        class="animal-select__trigger"
        role={props.showSearch ? undefined : 'combobox'}
        tabindex={props.showSearch || props.disabled ? undefined : 0}
        aria-disabled={props.showSearch ? undefined : props.disabled ? 'true' : undefined}
        {...(props.showSearch ? {} : comboboxA11y())}
        onClick={(event) => {
          if (props.disabled) return;
          if (event.target === searchEl && open()) return;
          if (open()) closeDropdown();
          else openDropdown();
        }}
      >
        <Show
          when={props.showSearch}
          fallback={
            <span
              data-part="value"
              class="animal-select__value"
              data-placeholder={currentLabel() ? undefined : ''}
            >
              {displayText()}
            </span>
          }
        >
          <input
            ref={(element) => {
              searchEl = element;
            }}
            data-part="search"
            class="animal-select__search"
            role="combobox"
            aria-autocomplete="list"
            aria-disabled={props.disabled ? 'true' : undefined}
            {...comboboxA11y()}
            value={open() ? (searchValue() ?? currentLabel() ?? '') : (currentLabel() ?? '')}
            placeholder={displayText()}
            disabled={props.disabled}
            autocomplete="off"
            onInput={handleSearchInput}
          />
        </Show>

        <Show when={showClear()}>
          <button
            type="button"
            data-part="clear"
            class="animal-select__clear"
            aria-label={text().clearAria}
            onClick={handleClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            ×
          </button>
        </Show>

        <span data-part="arrow" class="animal-select__arrow" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M3 4.5L6 7.5L9 4.5"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
      </div>

      <Show when={open()}>
        <div
          data-part="dropdown"
          class="animal-select__dropdown"
          data-side={geometry().side}
          data-align={geometry().align}
          role="listbox"
          id={listboxId}
          aria-label={props.ariaLabel}
          aria-labelledby={props.ariaLabelledby}
        >
          <Show
            when={filtered().length > 0}
            fallback={
              <div
                data-part="notFound"
                class="animal-select__not-found"
                role="option"
                aria-disabled="true"
                aria-selected="false"
              >
                {props.notFoundContent ?? text().notFound}
              </div>
            }
          >
            <For each={filtered()}>
              {(option) => (
                <div
                  id={optionId(option.key)}
                  data-part="option"
                  class="animal-select__option"
                  role="option"
                  aria-selected={option.key === currentValue() ? 'true' : 'false'}
                  data-selected={option.key === currentValue() ? '' : undefined}
                  data-active={option.key === activeKey() ? '' : undefined}
                  onClick={() => handleSelect(option.key)}
                  onMouseEnter={() => setActiveKey(option.key)}
                >
                  <span
                    data-part="optionDot"
                    class="animal-select__option-dot"
                    aria-hidden="true"
                  />
                  {option.label}
                  <Show when={option.key === currentValue()}>
                    <div data-part="pill" class="animal-select__pill" aria-hidden="true" />
                  </Show>
                </div>
              )}
            </For>
          </Show>
        </div>
      </Show>
    </div>
  );
}
