<script setup lang="ts" generic="T extends TableRecord">
import { clampPage, paginationPageCount } from '@animal-island/core';
import { computed, isVNode, ref, useAttrs } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import { Pagination } from '../pagination/index.js';
import type { TableColumn, TableEmits, TableProps, TablePagination, TableRecord } from './types.js';

defineOptions({ name: 'Table', inheritAttrs: false });

const props = withDefaults(defineProps<TableProps<T>>(), {
  columns: () => [],
  dataSource: () => [],
  rowKey: 'key',
  striped: true,
  showHeader: true,
  rowClassName: undefined,
  onRow: undefined,
  loading: false,
  scroll: undefined,
  pagination: undefined,
  messages: undefined,
});

const emit = defineEmits<TableEmits>();

const attrs = useAttrs();
const text = useScopedMessages('table', () => props.messages as never);

const config = computed<TablePagination>(() =>
  props.pagination ? (props.pagination as TablePagination) : {},
);
const paginated = computed(() => props.pagination !== false && props.pagination !== undefined);

const innerPage = ref(config.value.defaultCurrent ?? 1);
const innerPageSize = ref(config.value.defaultPageSize ?? 10);

const pageSize = computed(() =>
  paginated.value ? (config.value.pageSize ?? innerPageSize.value) : props.dataSource.length,
);
const pageCount = computed(() =>
  paginationPageCount(props.dataSource.length, pageSize.value),
);
const currentPage = computed(() =>
  paginated.value ? clampPage(config.value.current ?? innerPage.value, pageCount.value) : 1,
);
const pageData = computed(() =>
  paginated.value
    ? props.dataSource.slice(
        (currentPage.value - 1) * pageSize.value,
        currentPage.value * pageSize.value,
      )
    : props.dataSource,
);

function getRowKey(record: T, index: number): string {
  if (typeof props.rowKey === 'function') return props.rowKey(record);
  const value = (record as TableRecord)[props.rowKey];
  return value === null || value === undefined ? String(index) : String(value);
}

function rowClass(record: T, index: number): string[] {
  const extra =
    typeof props.rowClassName === 'function'
      ? props.rowClassName(record, index)
      : props.rowClassName;
  return ['animal-table__row', extra ?? ''].filter(Boolean);
}

function renderCell(column: TableColumn<T>, record: T, index: number) {
  const value = column.dataIndex ? (record as TableRecord)[column.dataIndex] : undefined;
  return column.render ? column.render(value, record, index) : (value as string | number | null);
}

function handleChange(page: number, size: number) {
  if (config.value.current === undefined) innerPage.value = page;
  if (config.value.pageSize === undefined) innerPageSize.value = size;
  config.value.onChange?.(page, size);
  emit('change', page, size);
}

const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="['animal-table', (attrs.class as string) ?? '']"
    :style="attrs.style"
    data-part="root"
    :data-scrollable="props.scroll ? '' : undefined"
    :data-loading="props.loading ? '' : undefined"
  >
    <table data-part="table" class="animal-table__table">
      <thead v-if="props.showHeader" data-part="thead" class="animal-table__thead">
        <tr data-part="headerRow" class="animal-table__header-row">
          <th
            v-for="(column, index) in props.columns"
            :key="index"
            data-part="headerCell"
            class="animal-table__header-cell"
            :style="{ width: column.width, textAlign: column.align ?? 'left', ...column.style }"
          >
            <component v-if="typeof column.title !== 'string'" :is="column.title" />
            <template v-else>{{ column.title }}</template>
          </th>
        </tr>
      </thead>

      <tbody data-part="tbody" class="animal-table__tbody">
        <tr v-if="props.dataSource.length === 0">
          <td
            data-part="emptyCell"
            class="animal-table__empty-cell"
            :colspan="Math.max(props.columns.length, 1)"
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
              <div>{{ text.emptyText }}</div>
            </div>
          </td>
        </tr>
        <template v-else>
          <tr
            v-for="(record, index) in pageData"
            :key="getRowKey(record, index)"
            v-bind="props.onRow?.(record, index) ?? {}"
            data-part="row"
            :data-striped="props.striped && index % 2 === 1 ? '' : undefined"
            :class="rowClass(record, index)"
          >
            <td
              v-for="(column, colIndex) in props.columns"
              :key="colIndex"
              data-part="cell"
              class="animal-table__cell"
              :style="{ textAlign: column.align ?? 'left', ...column.style }"
            >
              <component
                v-if="column.render && isVNode(renderCell(column, record, index))"
                :is="renderCell(column, record, index)"
              />
              <template v-else>{{ renderCell(column, record, index) }}</template>
            </td>
          </tr>
        </template>
      </tbody>
    </table>

    <div v-if="paginated" data-part="pagination" class="animal-table__pagination">
      <Pagination
        v-bind="config"
        :total="props.dataSource.length"
        :current="currentPage"
        :page-size="pageSize"
        @change="handleChange"
      />
    </div>

    <div v-if="props.loading" data-part="loading" class="animal-table__loading">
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
  </div>
</template>
