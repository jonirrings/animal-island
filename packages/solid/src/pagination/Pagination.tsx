import {
  clampPage,
  digitsOnly,
  fillTemplate,
  paginationItems,
  paginationPageCount,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { For, Show, createEffect, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export type PaginationVariant = 'orange' | 'teal';

export interface PaginationProps
  extends Omit<JSX.HTMLAttributes<HTMLElement>, 'class' | 'children' | 'onChange'> {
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
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Pagination —— L1（tools/contracts/contracts/pagination.ts）。
 *
 * 页码序列、页数计算与收敛都来自 core；组件只负责受控/非受控解析与交互。
 */
export function Pagination(props: PaginationProps): JSX.Element {
  const rest = omit(
    props,
    'total',
    'current',
    'defaultCurrent',
    'pageSize',
    'defaultPageSize',
    'showSizeChanger',
    'pageSizeOptions',
    'showQuickJumper',
    'showTotal',
    'disabled',
    'variant',
    'onChange',
    'onShowSizeChange',
    'messages',
    'class',
  );
  const text = useScopedMessages('pagination', () => props.messages);

  const [innerPage, setInnerPage] = createSignal(props.defaultCurrent ?? 1);
  const [innerPageSize, setInnerPageSize] = createSignal(props.defaultPageSize ?? 10);

  const pageSize = () => props.pageSize ?? innerPageSize();
  const pageCount = () => paginationPageCount(props.total, pageSize());
  const page = () => clampPage(props.current ?? innerPage(), pageCount());
  const items = () => paginationItems(page(), pageCount());

  const changePage = (next: number) => {
    const target = clampPage(next, pageCount());
    if (target === page()) return;
    if (props.current === undefined) setInnerPage(target);
    props.onChange?.(target, pageSize());
  };

  const changePageSize = (size: number) => {
    const nextPageCount = paginationPageCount(props.total, size);
    const targetPage = clampPage(page(), nextPageCount);
    if (props.pageSize === undefined) setInnerPageSize(size);
    if (props.current === undefined) setInnerPage(targetPage);
    props.onShowSizeChange?.(targetPage, size);
    if (targetPage !== page() || size !== pageSize()) {
      props.onChange?.(targetPage, size);
    }
  };

  const rootClass = () =>
    ['animal-pagination', `animal-pagination--${props.variant ?? 'orange'}`, props.class]
      .filter(Boolean)
      .join(' ');

  return (
    <nav
      {...rest}
      data-part="root"
      data-disabled={props.disabled ? '' : undefined}
      aria-label={text().ariaLabel}
      class={rootClass()}
    >
      <Show when={props.showTotal}>
        <span data-part="total" class="animal-pagination__total">
          {fillTemplate(text().total, { total: props.total })}
        </span>
      </Show>

      <button
        type="button"
        data-part="prev"
        class="animal-pagination__prev"
        disabled={props.disabled || page() <= 1}
        aria-label={text().prev}
        onClick={() => changePage(page() - 1)}
      >
        <ChevronLeft />
      </button>

      <For each={items()}>
        {(item) =>
          typeof item === 'number' ? (
            <button
              type="button"
              data-part="item"
              data-active={item === page() ? '' : undefined}
              class="animal-pagination__item"
              disabled={props.disabled}
              aria-current={item === page() ? 'page' : undefined}
              onClick={() => changePage(item)}
            >
              {item}
            </button>
          ) : (
            <span data-part="ellipsis" class="animal-pagination__ellipsis" aria-hidden="true">
              ···
            </span>
          )
        }
      </For>

      <button
        type="button"
        data-part="next"
        class="animal-pagination__next"
        disabled={props.disabled || page() >= pageCount()}
        aria-label={text().next}
        onClick={() => changePage(page() + 1)}
      >
        <ChevronRight />
      </button>

      <Show when={props.showSizeChanger}>
        <SizeChanger
          value={pageSize()}
          options={props.pageSizeOptions ?? [10, 20, 50, 100]}
          disabled={props.disabled}
          messages={text()}
          onChange={changePageSize}
        />
      </Show>

      <Show when={props.showQuickJumper}>
        <QuickJumper disabled={props.disabled} messages={text()} onJump={changePage} />
      </Show>
    </nav>
  );
}

type PaginationMessages = Messages['pagination'];

/** 每页条数切换器：胶囊触发器 + 上弹 listbox。 */
function SizeChanger(props: {
  value: number;
  options: number[];
  disabled?: boolean;
  messages: PaginationMessages;
  onChange: (size: number) => void;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  let root!: HTMLDivElement;

  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) return undefined;
      const handleMouseDown = (event: MouseEvent) => {
        if (root && !root.contains(event.target as Node)) setOpen(false);
      };
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') setOpen(false);
      };
      document.addEventListener('mousedown', handleMouseDown);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handleMouseDown);
        document.removeEventListener('keydown', handleKeyDown);
      };
    },
  );

  return (
    <div
      ref={root}
      data-part="sizeChanger"
      data-open={open() ? '' : undefined}
      class="animal-pagination__size-changer"
    >
      <button
        type="button"
        data-part="sizeTrigger"
        class="animal-pagination__size-trigger"
        disabled={props.disabled}
        aria-haspopup="listbox"
        aria-expanded={open() ? 'true' : 'false'}
        aria-label={fillTemplate(props.messages.sizeChanger, { size: props.value })}
        onClick={() => setOpen(!open())}
      >
        <span>{fillTemplate(props.messages.sizeOption, { size: props.value })}</span>
        <span data-part="caret" class="animal-pagination__caret">
          <CaretDown />
        </span>
      </button>

      <Show when={open()}>
        <ul
          data-part="sizeList"
          class="animal-pagination__size-list"
          role="listbox"
          aria-label={props.messages.sizeList}
        >
          <For each={props.options}>
            {(option) => (
              <li
                data-part="sizeOption"
                data-active={option === props.value ? '' : undefined}
                class="animal-pagination__size-option"
                role="option"
                aria-selected={option === props.value ? 'true' : 'false'}
                onClick={() => {
                  setOpen(false);
                  if (option !== props.value) props.onChange(option);
                }}
              >
                {fillTemplate(props.messages.sizeOption, { size: option })}
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}

/** 快速跳转：Enter 或失焦跳页。 */
function QuickJumper(props: {
  disabled?: boolean;
  messages: PaginationMessages;
  onJump: (page: number) => void;
}): JSX.Element {
  const [value, setValue] = createSignal('');

  const jump = () => {
    const page = Number.parseInt(value(), 10);
    setValue('');
    if (!Number.isNaN(page)) props.onJump(page);
  };

  return (
    <span data-part="jumper" class="animal-pagination__jumper">
      {props.messages.jumpPrefix}
      <input
        data-part="jumperInput"
        class="animal-pagination__jumper-input"
        value={value()}
        disabled={props.disabled}
        inputmode="numeric"
        aria-label={props.messages.jumpTo}
        onInput={(event) => setValue(digitsOnly(event.currentTarget.value))}
        onKeyDown={(event) => {
          if (event.key === 'Enter') jump();
        }}
        onBlur={jump}
      />
      {props.messages.jumpSuffix}
    </span>
  );
}

function ChevronLeft(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M15 5l-7 7 7 7"
      />
    </svg>
  );
}

function ChevronRight(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M9 5l7 7-7 7"
      />
    </svg>
  );
}

function CaretDown(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
      <path fill="currentColor" d="M12 16.5L5.5 9h13z" />
    </svg>
  );
}
