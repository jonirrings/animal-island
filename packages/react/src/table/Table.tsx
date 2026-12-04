'use client';

import {
  clampPage,
  paginationPageCount,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';
import { Pagination, type PaginationProps } from '../pagination/index.js';

export type TableRecord = Record<string, unknown>;

export interface TableColumn<T extends TableRecord = TableRecord> {
  /** 列标题 */
  title: ReactNode;
  /** 数据字段名 */
  dataIndex?: keyof T & string;
  /** 自定义单元格 */
  render?: (value: unknown, record: T, index: number) => ReactNode;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  fixed?: 'left' | 'right';
  style?: CSSProperties;
}

export type TablePagination = Omit<PaginationProps, 'total'>;

export interface TableProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onChange'> {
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
  onRow?: (record: TableRecord, index: number) => HTMLAttributes<HTMLTableRowElement>;
  /** 加载中 */
  loading?: boolean;
  /** 滚动设置；传入即启用双向滚动容器 */
  scroll?: { x?: number | string; y?: number | string };
  /** 分页配置；false 或缺省不分页 */
  pagination?: false | TablePagination;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['table']>;
}

/**
 * Table —— L1（tools/contracts/contracts/table.ts）。
 *
 * 客户端分页：`pagination` 传入对象即按 dataSource 切片；current / pageSize
 * 受控时以传入值为准，否则组件自己维护。分页控件复用 Pagination。
 */
export function Table({
  columns = [],
  dataSource = [],
  rowKey = 'key',
  striped = true,
  showHeader = true,
  rowClassName,
  onRow,
  loading = false,
  scroll,
  pagination,
  messages,
  className,
  ...rest
}: TableProps) {
  const text = useScopedMessages('table', messages);
  const paginated = pagination !== false && pagination !== undefined;
  const config = (paginated ? pagination : {}) as TablePagination;

  const [innerPage, setInnerPage] = useState(() => config.defaultCurrent ?? 1);
  const [innerPageSize, setInnerPageSize] = useState(() => config.defaultPageSize ?? 10);

  const pageSize = paginated ? (config.pageSize ?? innerPageSize) : dataSource.length;
  const pageCount = paginationPageCount(dataSource.length, pageSize);
  const currentPage = paginated ? clampPage(config.current ?? innerPage, pageCount) : 1;
  const pageData = paginated
    ? dataSource.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : dataSource;

  const getRowKey = (record: TableRecord, index: number): string => {
    if (typeof rowKey === 'function') return rowKey(record);
    const value = record[rowKey];
    return value === null || value === undefined ? String(index) : String(value);
  };

  const renderCell = (column: TableColumn, record: TableRecord, index: number): ReactNode => {
    const value = column.dataIndex ? record[column.dataIndex] : undefined;
    return column.render ? column.render(value, record, index) : (value as ReactNode);
  };

  return (
    <div
      {...rest}
      data-part="root"
      data-scrollable={scroll ? '' : undefined}
      data-loading={loading ? '' : undefined}
      className={cx('animal-table', className)}
    >
      <table data-part="table" className="animal-table__table">
        {showHeader ? (
          <thead data-part="thead" className="animal-table__thead">
            <tr data-part="headerRow" className="animal-table__header-row">
              {columns.map((column, index) => (
                <th
                  key={index}
                  data-part="headerCell"
                  className="animal-table__header-cell"
                  style={{
                    width: column.width,
                    textAlign: column.align ?? 'left',
                    ...column.style,
                  }}
                >
                  {column.title}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}

        <tbody data-part="tbody" className="animal-table__tbody">
          {dataSource.length === 0 ? (
            <tr>
              <td
                data-part="emptyCell"
                className="animal-table__empty-cell"
                colSpan={Math.max(columns.length, 1)}
              >
                <div data-part="emptyContent" className="animal-table__empty-content">
                  <svg
                    data-part="emptyIcon"
                    className="animal-table__empty-icon"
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
                  <div>{text.emptyText}</div>
                </div>
              </td>
            </tr>
          ) : (
            pageData.map((record, index) => (
              <tr
                key={getRowKey(record, index)}
                data-part="row"
                data-striped={striped && index % 2 === 1 ? '' : undefined}
                className={cx(
                  'animal-table__row',
                  rowClassName
                    ? typeof rowClassName === 'function'
                      ? rowClassName(record, index)
                      : rowClassName
                    : undefined,
                )}
                {...onRow?.(record, index)}
              >
                {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    data-part="cell"
                    className="animal-table__cell"
                    style={{
                      textAlign: column.align ?? 'left',
                      ...column.style,
                    }}
                  >
                    {renderCell(column, record, index)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>

      {paginated ? (
        <div data-part="pagination" className="animal-table__pagination">
          <Pagination
            {...config}
            total={dataSource.length}
            current={currentPage}
            pageSize={pageSize}
            onChange={(page, size) => {
              if (config.current === undefined) setInnerPage(page);
              if (config.pageSize === undefined) setInnerPageSize(size);
              config.onChange?.(page, size);
            }}
          />
        </div>
      ) : null}

      {loading ? (
        <div data-part="loading" className="animal-table__loading">
          <div data-part="spinner" className="animal-table__spinner">
            <svg viewBox="0 0 50 50" width="40" height="40" aria-hidden="true">
              <circle
                cx="25"
                cy="25"
                r="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="31.4 31.4"
              />
            </svg>
          </div>
        </div>
      ) : null}
    </div>
  );
}

Table.displayName = 'Table';
