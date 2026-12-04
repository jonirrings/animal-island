import { clampPage, paginationPageCount } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import { For, Show, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';
import { Pagination, type PaginationProps } from '../pagination/index.js';

export type TableRecord = Record<string, unknown>;

export interface TableColumn<T extends TableRecord = TableRecord> {
  /** 列标题 */
  title: JSX.Element;
  /** 数据字段名 */
  dataIndex?: keyof T & string;
  /** 自定义单元格 */
  render?: (value: unknown, record: T, index: number) => JSX.Element;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  fixed?: 'left' | 'right';
  style?: JSX.CSSProperties;
}

export type TablePagination = Omit<PaginationProps, 'total'>;

export interface TableProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'onChange'> {
  /** 列定义 */
  columns?: TableColumn[];
  /** 数据 */
  dataSource?: TableRecord[];
  /** 行 key：字段名或取值函数，默认 key */
  rowKey?: string | ((record: TableRecord) => string);
  /** 斑马纹，默认开启 */
  striped?: boolean;
  /** 是否显示表头 */
  showHeader?: boolean;
  /** 行类名 */
  rowClassName?: string | ((record: TableRecord, index: number) => string);
  /** 行属性 */
  onRow?: (record: TableRecord, index: number) => Record<string, unknown>;
  /** 加载中 */
  loading?: boolean;
  /** 滚动设置 */
  scroll?: { x?: number | string; y?: number | string };
  /** 分页配置；false 或缺省不分页 */
  pagination?: false | TablePagination;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['table']>;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Table —— L1（tools/contracts/contracts/table.ts）。
 *
 * Solid 的 `<For>` 以对象引用作为键，因此 `rowKey` 在这里不参与渲染；
 * prop 仍保留，保证四框架的签名一致。
 */
export function Table(props: TableProps): JSX.Element {
  const rest = omit(
    props,
    'columns',
    'dataSource',
    'rowKey',
    'striped',
    'showHeader',
    'rowClassName',
    'onRow',
    'loading',
    'scroll',
    'pagination',
    'messages',
    'class',
  );
  const text = useScopedMessages('table', () => props.messages);

  const paginated = () => props.pagination !== false && props.pagination !== undefined;
  const config = () => (paginated() ? (props.pagination as TablePagination) : {});

  const [innerPage, setInnerPage] = createSignal(config().defaultCurrent ?? 1);
  const [innerPageSize, setInnerPageSize] = createSignal(config().defaultPageSize ?? 10);

  const pageSize = () =>
    paginated() ? (config().pageSize ?? innerPageSize()) : (props.dataSource ?? []).length;
  const pageCount = () => paginationPageCount((props.dataSource ?? []).length, pageSize());
  const currentPage = () => (paginated() ? clampPage(config().current ?? innerPage(), pageCount()) : 1);
  const pageData = () => {
    const data = props.dataSource ?? [];
    if (!paginated()) return data;
    const start = (currentPage() - 1) * pageSize();
    return data.slice(start, start + pageSize());
  };

  const rowClass = (record: TableRecord, index: number): string => {
    const extra =
      typeof props.rowClassName === 'function'
        ? props.rowClassName(record, index)
        : props.rowClassName;
    return ['animal-table__row', extra].filter(Boolean).join(' ');
  };

  const cellStyle = (column: TableColumn): JSX.CSSProperties => ({
    width: column.width === undefined ? undefined : String(column.width),
    'text-align': column.align ?? 'left',
    ...column.style,
  });

  const renderCell = (
    column: TableColumn,
    record: TableRecord,
    index: number,
  ): JSX.Element => {
    const value = column.dataIndex ? record[column.dataIndex] : undefined;
    if (column.render) return column.render(value, record, index);
    return value as JSX.Element;
  };

  const columns = () => props.columns ?? [];

  return (
    <div
      {...rest}
      data-part="root"
      data-scrollable={props.scroll ? '' : undefined}
      data-loading={props.loading ? '' : undefined}
      class={['animal-table', props.class].filter(Boolean).join(' ')}
    >
      <table data-part="table" class="animal-table__table">
        <Show when={props.showHeader ?? true}>
          <thead data-part="thead" class="animal-table__thead">
            <tr data-part="headerRow" class="animal-table__header-row">
              <For each={columns()}>
                {(column) => (
                  <th
                    data-part="headerCell"
                    class="animal-table__header-cell"
                    style={cellStyle(column)}
                  >
                    {column.title}
                  </th>
                )}
              </For>
            </tr>
          </thead>
        </Show>

        <tbody data-part="tbody" class="animal-table__tbody">
          <Show
            when={(props.dataSource ?? []).length > 0}
            fallback={
              <tr>
                <td
                  data-part="emptyCell"
                  class="animal-table__empty-cell"
                  colspan={Math.max(columns().length, 1)}
                >
                  <div data-part="emptyContent" class="animal-table__empty-content">
                    <svg
                      data-part="emptyIcon"
                      class="animal-table__empty-icon"
                      viewBox="0 0 24 24"
                      width="48"
                      height="48"
                      aria-hidden="true"
                    >
                      <path
                        fill="currentColor"
                        d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 10h2v7H7zm4-3h2v10h-2zm4 6h2v4h-2z"
                      />
                    </svg>
                    <div>{text().emptyText}</div>
                  </div>
                </td>
              </tr>
            }
          >
            <For each={pageData()}>
              {(record, index) => (
                <tr
                  data-part="row"
                  data-striped={
                    (props.striped ?? true) && index() % 2 === 1 ? '' : undefined
                  }
                  class={rowClass(record, index())}
                  {...(props.onRow?.(record, index()) ?? {})}
                >
                  <For each={columns()}>
                    {(column) => (
                      <td
                        data-part="cell"
                        class="animal-table__cell"
                        style={cellStyle(column)}
                      >
                        {renderCell(column, record, index())}
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </Show>
        </tbody>
      </table>

      <Show when={paginated()}>
        <div data-part="pagination" class="animal-table__pagination">
          <Pagination
            total={(props.dataSource ?? []).length}
            current={currentPage()}
            pageSize={pageSize()}
            showSizeChanger={config().showSizeChanger}
            pageSizeOptions={config().pageSizeOptions}
            showQuickJumper={config().showQuickJumper}
            showTotal={config().showTotal}
            disabled={config().disabled}
            variant={config().variant}
            messages={config().messages}
            class={config().class}
            onChange={(page, size) => {
              if (config().current === undefined) setInnerPage(page);
              if (config().pageSize === undefined) setInnerPageSize(size);
              config().onChange?.(page, size);
            }}
            onShowSizeChange={(current, size) => config().onShowSizeChange?.(current, size)}
          />
        </div>
      </Show>

      <Show when={props.loading}>
        <div data-part="loading" class="animal-table__loading">
          <div data-part="spinner" class="animal-table__spinner">
            <svg viewBox="0 0 50 50" width="40" height="40" aria-hidden="true">
              <circle
                cx="25"
                cy="25"
                r="20"
                fill="none"
                stroke="currentColor"
                stroke-width="4"
                stroke-linecap="round"
                stroke-dasharray="31.4 31.4"
              />
            </svg>
          </div>
        </div>
      </Show>
    </div>
  );
}
