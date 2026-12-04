<script lang="ts">
  import { clampPage, paginationPageCount } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import { Pagination } from '../pagination/index.js';
  import type { TableProps, TablePagination, TableRecord } from './types.js';

  let {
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
    class: klass,
    ...rest
  }: TableProps = $props();

  const text = $derived(useScopedMessages('table', messages));

  const paginated = $derived(pagination !== false && pagination !== undefined);
  const config = $derived((paginated ? pagination : {}) as TablePagination);

  // svelte-ignore state_referenced_locally
  let innerPage = $state(config.defaultCurrent ?? 1);
  // svelte-ignore state_referenced_locally
  let innerPageSize = $state(config.defaultPageSize ?? 10);

  const pageSize = $derived(paginated ? (config.pageSize ?? innerPageSize) : dataSource.length);
  const pageCount = $derived(paginationPageCount(dataSource.length, pageSize));
  const currentPage = $derived(paginated ? clampPage(config.current ?? innerPage, pageCount) : 1);
  const pageData = $derived(
    paginated
      ? dataSource.slice((currentPage - 1) * pageSize, currentPage * pageSize)
      : dataSource,
  );

  function getRowKey(record: TableRecord, index: number): string {
    if (typeof rowKey === 'function') return rowKey(record);
    const value = record[rowKey];
    return value === null || value === undefined ? String(index) : String(value);
  }

  function rowClass(record: TableRecord, index: number): string {
    const extra =
      typeof rowClassName === 'function' ? rowClassName(record, index) : rowClassName;
    return cx('animal-table__row', extra);
  }

  function cellValue(column: (typeof columns)[number], record: TableRecord, index: number) {
    const value = column.dataIndex ? record[column.dataIndex] : undefined;
    return column.render ? column.render(value, record, index) : (value as string | number);
  }

  function handleChange(page: number, size: number) {
    if (config.current === undefined) innerPage = page;
    if (config.pageSize === undefined) innerPageSize = size;
    config.onChange?.(page, size);
  }

  const rootClass = $derived(cx('animal-table', className, klass));
</script>

<div
  {...rest}
  data-part="root"
  data-scrollable={scroll ? '' : undefined}
  data-loading={loading ? '' : undefined}
  class={rootClass}
>
  <table data-part="table" class="animal-table__table">
    {#if showHeader}
      <thead data-part="thead" class="animal-table__thead">
        <tr data-part="headerRow" class="animal-table__header-row">
          {#each columns as column, index (index)}
            <th
              data-part="headerCell"
              class="animal-table__header-cell"
              style="width: {column.width ?? ''}; text-align: {column.align ?? 'left'}; {column.style ??
                ''}"
            >
              {column.title}
            </th>
          {/each}
        </tr>
      </thead>
    {/if}

    <tbody data-part="tbody" class="animal-table__tbody">
      {#if dataSource.length === 0}
        <tr>
          <td
            data-part="emptyCell"
            class="animal-table__empty-cell"
            colspan={Math.max(columns.length, 1)}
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
              <div>{text.emptyText}</div>
            </div>
          </td>
        </tr>
      {:else}
        {#each pageData as record, index (getRowKey(record, index))}
          <tr
            {...onRow?.(record, index) ?? {}}
            data-part="row"
            data-striped={striped && index % 2 === 1 ? '' : undefined}
            class={rowClass(record, index)}
          >
            {#each columns as column, colIndex (colIndex)}
              <td
                data-part="cell"
                class="animal-table__cell"
                style="text-align: {column.align ?? 'left'}; {column.style ?? ''}"
              >
                {cellValue(column, record, index)}
              </td>
            {/each}
          </tr>
        {/each}
      {/if}
    </tbody>
  </table>

  {#if paginated}
    <div data-part="pagination" class="animal-table__pagination">
      <Pagination
        {...config}
        total={dataSource.length}
        current={currentPage}
        pageSize={pageSize}
        onChange={handleChange}
      />
    </div>
  {/if}

  {#if loading}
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
  {/if}
</div>
