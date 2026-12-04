'use client';

import {
  clampPage,
  digitsOnly,
  fillTemplate,
  paginationItems,
  paginationPageCount,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export type PaginationVariant = 'orange' | 'teal';

export interface PaginationProps
  extends Omit<ComponentPropsWithoutRef<'nav'>, 'children' | 'onChange'> {
  /** 数据总数 */
  total: number;
  /** 当前页（受控）；缺省时组件自己维护 */
  current?: number;
  /** 非受控的初始页 */
  defaultCurrent?: number;
  /** 每页条数（受控）；缺省时组件自己维护 */
  pageSize?: number;
  /** 非受控的初始每页条数 */
  defaultPageSize?: number;
  /** 是否显示每页条数切换器 */
  showSizeChanger?: boolean;
  /** 可选的每页条数 */
  pageSizeOptions?: number[];
  /** 是否显示快速跳转输入框 */
  showQuickJumper?: boolean;
  /** 是否显示总条数文本 */
  showTotal?: boolean;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** 配色：orange 琥珀 / teal 青 */
  variant?: PaginationVariant;
  /** 页码或每页条数变化时触发 */
  onChange?: (page: number, pageSize: number) => void;
  /** 每页条数变化时触发 */
  onShowSizeChange?: (current: number, size: number) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['pagination']>;
}

/**
 * Pagination —— L1（tools/contracts/contracts/pagination.ts）。
 *
 * 页码序列、页数计算与收敛都来自 core；组件只负责受控/非受控解析与交互。
 */
export function Pagination({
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
  ...rest
}: PaginationProps) {
  const text = useScopedMessages('pagination', messages);
  const [innerPage, setInnerPage] = useState(defaultCurrent);
  const [innerPageSize, setInnerPageSize] = useState(defaultPageSize);

  const pageSize = pageSizeProp ?? innerPageSize;
  const pageCount = paginationPageCount(total, pageSize);
  const page = clampPage(current ?? innerPage, pageCount);
  const items = paginationItems(page, pageCount);

  const changePage = (next: number) => {
    const target = clampPage(next, pageCount);
    if (target === page) return;
    if (current === undefined) setInnerPage(target);
    onChange?.(target, pageSize);
  };

  const changePageSize = (size: number) => {
    const nextPageCount = paginationPageCount(total, size);
    const targetPage = clampPage(page, nextPageCount);
    if (pageSizeProp === undefined) setInnerPageSize(size);
    if (current === undefined) setInnerPage(targetPage);
    onShowSizeChange?.(targetPage, size);
    if (targetPage !== page || size !== pageSize) onChange?.(targetPage, size);
  };

  return (
    <nav
      {...rest}
      data-part="root"
      data-disabled={disabled ? '' : undefined}
      aria-label={text.ariaLabel}
      className={cx('animal-pagination', `animal-pagination--${variant}`, className)}
    >
      {showTotal ? (
        <span data-part="total" className="animal-pagination__total">
          {fillTemplate(text.total, { total })}
        </span>
      ) : null}

      <button
        type="button"
        data-part="prev"
        className="animal-pagination__prev"
        disabled={disabled || page <= 1}
        aria-label={text.prev}
        onClick={() => changePage(page - 1)}
      >
        <ChevronLeft />
      </button>

      {items.map((item) =>
        typeof item === 'number' ? (
          <button
            key={item}
            type="button"
            data-part="item"
            data-active={item === page ? '' : undefined}
            className="animal-pagination__item"
            disabled={disabled}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => changePage(item)}
          >
            {item}
          </button>
        ) : (
          <span
            key={item}
            data-part="ellipsis"
            className="animal-pagination__ellipsis"
            aria-hidden="true"
          >
            ···
          </span>
        ),
      )}

      <button
        type="button"
        data-part="next"
        className="animal-pagination__next"
        disabled={disabled || page >= pageCount}
        aria-label={text.next}
        onClick={() => changePage(page + 1)}
      >
        <ChevronRight />
      </button>

      {showSizeChanger ? (
        <SizeChanger
          value={pageSize}
          options={pageSizeOptions ?? [10, 20, 50, 100]}
          disabled={disabled}
          messages={text}
          onChange={changePageSize}
        />
      ) : null}

      {showQuickJumper ? (
        <QuickJumper disabled={disabled} messages={text} onJump={changePage} />
      ) : null}
    </nav>
  );
}

type PaginationMessages = Messages['pagination'];

/** 每页条数切换器：胶囊触发器 + 上弹 listbox。 */
function SizeChanger({
  value,
  options,
  disabled,
  messages,
  onChange,
}: {
  value: number;
  options: number[];
  disabled?: boolean;
  messages: PaginationMessages;
  onChange: (size: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleMouseDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      data-part="sizeChanger"
      data-open={open ? '' : undefined}
      className="animal-pagination__size-changer"
    >
      <button
        type="button"
        data-part="sizeTrigger"
        className="animal-pagination__size-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={fillTemplate(messages.sizeChanger, { size: value })}
        onClick={() => setOpen((previous) => !previous)}
      >
        <span>{fillTemplate(messages.sizeOption, { size: value })}</span>
        <span data-part="caret" className="animal-pagination__caret">
          <CaretDown />
        </span>
      </button>

      {open ? (
        <ul
          data-part="sizeList"
          className="animal-pagination__size-list"
          role="listbox"
          aria-label={messages.sizeList}
        >
          {options.map((option) => (
            <li
              key={option}
              data-part="sizeOption"
              data-active={option === value ? '' : undefined}
              className="animal-pagination__size-option"
              role="option"
              aria-selected={option === value}
              onClick={() => {
                setOpen(false);
                if (option !== value) onChange(option);
              }}
            >
              {fillTemplate(messages.sizeOption, { size: option })}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** 快速跳转：Enter 或失焦跳页。 */
function QuickJumper({
  disabled,
  messages,
  onJump,
}: {
  disabled?: boolean;
  messages: PaginationMessages;
  onJump: (page: number) => void;
}) {
  const [value, setValue] = useState('');

  const jump = () => {
    const page = Number.parseInt(value, 10);
    setValue('');
    if (!Number.isNaN(page)) onJump(page);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') jump();
  };

  return (
    <span data-part="jumper" className="animal-pagination__jumper">
      {messages.jumpPrefix}
      <input
        data-part="jumperInput"
        className="animal-pagination__jumper-input"
        value={value}
        disabled={disabled}
        inputMode="numeric"
        aria-label={messages.jumpTo}
        onChange={(event) => setValue(digitsOnly(event.target.value))}
        onKeyDown={handleKeyDown}
        onBlur={jump}
      />
      {messages.jumpSuffix}
    </span>
  );
}

function ChevronLeft() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 5l-7 7 7 7"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 5l7 7-7 7"
      />
    </svg>
  );
}

function CaretDown() {
  return (
    <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M12 16.5L5.5 9h13z" />
    </svg>
  );
}

Pagination.displayName = 'Pagination';
