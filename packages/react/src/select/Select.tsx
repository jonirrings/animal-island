'use client';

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
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export type { SelectOption };
export type SelectVariant = 'default' | 'game';

export interface SelectProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue'> {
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
  notFoundContent?: ReactNode;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['select']>;
  /** 无可见 label 时的无障碍名 */
  ariaLabel?: string;
  /** 关联外部可见 label 的 id */
  ariaLabelledby?: string;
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
 * 过滤、高亮移动与浮层方向都来自 `@animal-island/core`；这里只负责事件绑定与渲染。
 * 下拉不是 portal：它绝对定位在 root 内，方向由 data-side / data-align 交给 CSS。
 */
export function Select({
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
  ...rest
}: SelectProps) {
  const text = useScopedMessages('select', messages);
  const [innerValue, setInnerValue] = useState(defaultValue);
  const controlled = isControlled(value);
  const currentValue = controlled ? (value as string) : innerValue;

  const [open, setOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [searchValue, setSearchValue] = useState<string | null>(null);
  const [hovered, setHovered] = useState(false);
  const [geometry, setGeometry] = useState<DropdownGeometry>({ side: 'below', align: 'right' });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const listboxId = `animal-select-${instanceId}-listbox`;
  const optionId = (key: string) => `animal-select-${instanceId}-option-${key}`;

  const currentLabel = options.find((option) => option.key === currentValue)?.label;
  const displayText = currentLabel ?? placeholder ?? text.placeholder;

  const filtered = useMemo(() => {
    if (!showSearch || filterOption === false) return options;
    const matcher =
      typeof filterOption === 'function'
        ? filterOption
        : (query: string, option: SelectOption) =>
            option[optionFilterProp].toLowerCase().includes(query.toLowerCase());
    return filterSelectOptions(options, searchValue, matcher);
  }, [options, showSearch, filterOption, optionFilterProp, searchValue]);

  const focusTrigger = () => {
    if (showSearch) searchRef.current?.focus();
    else triggerRef.current?.focus();
  };

  const closeDropdown = () => {
    setOpen(false);
    setActiveKey(null);
    if (searchValue) onSearch?.('');
    setSearchValue(null);
  };

  const openDropdown = () => {
    const trigger = triggerRef.current;
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      setGeometry(
        computeDropdownGeometry({
          trigger: rect,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          dropdownHeight: estimateDropdownHeight(options.length),
          variant,
        }),
      );
    }
    setOpen(true);
  };

  // 点外部关闭。
  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event: globalThis.MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) closeDropdown();
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  });

  // 展开或过滤结果变化时，把高亮落到仍然可见的旧高亮 / 当前值 / 第一项。
  useEffect(() => {
    if (!open) return;
    setActiveKey((previous) => resolveSelectActive(filtered, previous, currentValue));
  }, [open, currentValue, filtered]);

  const handleSelect = (key: string) => {
    if (!controlled) setInnerValue(key);
    onChange?.(key);
    closeDropdown();
    focusTrigger();
  };

  const handleClear = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!controlled) setInnerValue('');
    onChange?.('');
    onClear?.();
    focusTrigger();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    // 只接管 trigger 与搜索框：清除按钮保留自己的 Enter / Space 行为。
    if (event.target !== triggerRef.current && event.target !== searchRef.current) return;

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
        setSearchValue(null);
        onSearch?.('');
        return;
      }
      closeDropdown();
      focusTrigger();
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      setActiveKey((previous) => moveSelectActive(filtered, previous, 1));
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      setActiveKey((previous) => moveSelectActive(filtered, previous, -1));
    } else if (key === 'Home') {
      event.preventDefault();
      setActiveKey(filtered[0]?.key ?? null);
    } else if (key === 'End') {
      event.preventDefault();
      setActiveKey(filtered[filtered.length - 1]?.key ?? null);
    } else if (key === 'Enter' || (key === ' ' && !showSearch)) {
      event.preventDefault();
      if (activeKey && filtered.some((option) => option.key === activeKey)) {
        handleSelect(activeKey);
      }
    }
  };

  const showClear = allowClear && Boolean(currentValue) && !disabled && hovered;
  const state = open ? 'open' : 'closed';
  const comboboxA11y = {
    'aria-haspopup': 'listbox' as const,
    'aria-expanded': open,
    'aria-controls': open ? listboxId : undefined,
    'aria-activedescendant': open && activeKey ? optionId(activeKey) : undefined,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
  };

  return (
    <div
      {...rest}
      ref={rootRef}
      data-part="root"
      className={cx('animal-select', variant === 'game' && 'animal-select--game', className)}
      data-state={state}
      {...(disabled ? { 'data-disabled': '' } : {})}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        ref={triggerRef}
        data-part="trigger"
        className="animal-select__trigger"
        role={showSearch ? undefined : 'combobox'}
        tabIndex={showSearch || disabled ? undefined : 0}
        aria-disabled={showSearch ? undefined : disabled || undefined}
        {...(showSearch ? {} : comboboxA11y)}
        onClick={(event) => {
          if (disabled) return;
          // 点搜索框内部只是为了移动光标，不应该把已展开的下拉收起来。
          if (event.target === searchRef.current && open) return;
          if (open) closeDropdown();
          else openDropdown();
        }}
      >
        {showSearch ? (
          <input
            ref={searchRef}
            data-part="search"
            className="animal-select__search"
            role="combobox"
            aria-autocomplete="list"
            aria-disabled={disabled || undefined}
            {...comboboxA11y}
            value={open ? (searchValue ?? currentLabel ?? '') : (currentLabel ?? '')}
            placeholder={displayText}
            disabled={disabled}
            autoComplete="off"
            onChange={(event) => {
              const next = event.target.value;
              // 输入框此刻显示的是选中项 label 时，应把输入当作新查询词而不是追加到 label 后面。
              const editingLabel =
                searchValue === null &&
                Boolean(currentValue) &&
                Boolean(currentLabel) &&
                next.startsWith(currentLabel as string);
              const query = editingLabel ? next.slice((currentLabel as string).length) : next;
              setSearchValue(query);
              onSearch?.(query);
              if (!open) openDropdown();
            }}
          />
        ) : (
          <span
            data-part="value"
            className="animal-select__value"
            {...(currentLabel ? {} : { 'data-placeholder': '' })}
          >
            {displayText}
          </span>
        )}

        {showClear && (
          <button
            type="button"
            data-part="clear"
            className="animal-select__clear"
            aria-label={text.clearAria}
            onClick={handleClear}
            onMouseDown={(event) => event.preventDefault()}
          >
            ×
          </button>
        )}

        <span data-part="arrow" className="animal-select__arrow" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M3 4.5L6 7.5L9 4.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>

      {open && (
        <div
          data-part="dropdown"
          className="animal-select__dropdown"
          data-side={geometry.side}
          data-align={geometry.align}
          role="listbox"
          id={listboxId}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
        >
          {filtered.length === 0 ? (
            // listbox 必须包含 option（aria-required-children），空态渲染成禁用的 option。
            <div
              data-part="notFound"
              className="animal-select__not-found"
              role="option"
              aria-disabled="true"
              aria-selected="false"
            >
              {notFoundContent ?? text.notFound}
            </div>
          ) : (
            filtered.map((option) => {
              const selected = option.key === currentValue;
              return (
                <div
                  key={option.key}
                  id={optionId(option.key)}
                  data-part="option"
                  className="animal-select__option"
                  role="option"
                  aria-selected={selected}
                  {...(selected ? { 'data-selected': '' } : {})}
                  {...(option.key === activeKey ? { 'data-active': '' } : {})}
                  onClick={() => handleSelect(option.key)}
                  onMouseEnter={() => setActiveKey(option.key)}
                >
                  <span data-part="optionDot" className="animal-select__option-dot" aria-hidden="true" />
                  {option.label}
                  {selected && <div data-part="pill" className="animal-select__pill" aria-hidden="true" />}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

Select.displayName = 'Select';
