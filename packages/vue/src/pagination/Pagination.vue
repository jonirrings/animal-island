<script setup lang="ts">
import {
  clampPage,
  digitsOnly,
  fillTemplate,
  paginationItems,
  paginationPageCount,
} from '@animal-island/core';
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { PaginationEmits, PaginationProps } from './types.js';

defineOptions({ name: 'Pagination' });

const props = withDefaults(defineProps<PaginationProps>(), {
  current: undefined,
  defaultCurrent: 1,
  pageSize: undefined,
  defaultPageSize: 10,
  showSizeChanger: false,
  pageSizeOptions: undefined,
  showQuickJumper: false,
  showTotal: false,
  disabled: false,
  variant: 'orange',
  messages: undefined,
});

const emit = defineEmits<PaginationEmits>();

const text = useScopedMessages('pagination', () => props.messages);

// 内部状态：仅在非受控（未传对应 prop）时生效。
const innerPage = ref(props.defaultCurrent);
const innerPageSize = ref(props.defaultPageSize);

const pageSize = computed(() => props.pageSize ?? innerPageSize.value);
const pageCount = computed(() => paginationPageCount(props.total, pageSize.value));
const page = computed(() => clampPage(props.current ?? innerPage.value, pageCount.value));
const items = computed(() => paginationItems(page.value, pageCount.value));

const sizeOptions = computed(() => props.pageSizeOptions ?? [10, 20, 50, 100]);

function changePage(next: number) {
  const target = clampPage(next, pageCount.value);
  if (target === page.value) return;
  if (props.current === undefined) innerPage.value = target;
  emit('update:current', target);
  emit('change', target, pageSize.value);
}

function changePageSize(size: number) {
  const nextPageCount = paginationPageCount(props.total, size);
  const targetPage = clampPage(page.value, nextPageCount);
  if (props.pageSize === undefined) innerPageSize.value = size;
  if (props.current === undefined) innerPage.value = targetPage;
  emit('update:pageSize', size);
  emit('update:current', targetPage);
  emit('showSizeChange', targetPage, size);
  if (targetPage !== page.value || size !== pageSize.value) {
    emit('change', targetPage, size);
  }
}

// ---------- 每页条数切换器 ----------
const sizeOpen = ref(false);
const sizeChangerRef = ref<HTMLDivElement | null>(null);

function handleSizeMouseDown(event: MouseEvent) {
  if (sizeChangerRef.value && !sizeChangerRef.value.contains(event.target as Node)) {
    sizeOpen.value = false;
  }
}

function handleSizeKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') sizeOpen.value = false;
}

watch(sizeOpen, (open) => {
  if (open) {
    document.addEventListener('mousedown', handleSizeMouseDown);
    document.addEventListener('keydown', handleSizeKeyDown);
  } else {
    document.removeEventListener('mousedown', handleSizeMouseDown);
    document.removeEventListener('keydown', handleSizeKeyDown);
  }
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleSizeMouseDown);
  document.removeEventListener('keydown', handleSizeKeyDown);
});

function selectSize(size: number) {
  sizeOpen.value = false;
  if (size !== pageSize.value) changePageSize(size);
}

// ---------- 快速跳转 ----------
const jumperText = ref('');

function jump() {
  const target = Number.parseInt(jumperText.value, 10);
  jumperText.value = '';
  if (!Number.isNaN(target)) changePage(target);
}
</script>

<template>
  <nav
    data-part="root"
    :data-disabled="props.disabled ? '' : undefined"
    :aria-label="text.ariaLabel"
    :class="['animal-pagination', `animal-pagination--${props.variant}`]"
  >
    <span v-if="props.showTotal" data-part="total" class="animal-pagination__total">
      {{ fillTemplate(text.total, { total: props.total }) }}
    </span>

    <button
      type="button"
      data-part="prev"
      class="animal-pagination__prev"
      :disabled="props.disabled || page <= 1"
      :aria-label="text.prev"
      @click="changePage(page - 1)"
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

    <template v-for="item in items" :key="item">
      <button
        v-if="typeof item === 'number'"
        type="button"
        data-part="item"
        :data-active="item === page ? '' : undefined"
        class="animal-pagination__item"
        :disabled="props.disabled"
        :aria-current="item === page ? 'page' : undefined"
        @click="changePage(item)"
      >
        {{ item }}
      </button>
      <span
        v-else
        data-part="ellipsis"
        class="animal-pagination__ellipsis"
        aria-hidden="true"
      >
        ···
      </span>
    </template>

    <button
      type="button"
      data-part="next"
      class="animal-pagination__next"
      :disabled="props.disabled || page >= pageCount"
      :aria-label="text.next"
      @click="changePage(page + 1)"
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

    <div
      v-if="props.showSizeChanger"
      ref="sizeChangerRef"
      data-part="sizeChanger"
      :data-open="sizeOpen ? '' : undefined"
      class="animal-pagination__size-changer"
    >
      <button
        type="button"
        data-part="sizeTrigger"
        class="animal-pagination__size-trigger"
        :disabled="props.disabled"
        aria-haspopup="listbox"
        :aria-expanded="sizeOpen"
        :aria-label="fillTemplate(text.sizeChanger, { size: pageSize })"
        @click="sizeOpen = !sizeOpen"
      >
        <span>{{ fillTemplate(text.sizeOption, { size: pageSize }) }}</span>
        <span data-part="caret" class="animal-pagination__caret">
          <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M12 16.5L5.5 9h13z" />
          </svg>
        </span>
      </button>

      <ul
        v-if="sizeOpen"
        data-part="sizeList"
        class="animal-pagination__size-list"
        role="listbox"
        :aria-label="text.sizeList"
      >
        <li
          v-for="option in sizeOptions"
          :key="option"
          data-part="sizeOption"
          :data-active="option === pageSize ? '' : undefined"
          class="animal-pagination__size-option"
          role="option"
          :aria-selected="option === pageSize"
          @click="selectSize(option)"
        >
          {{ fillTemplate(text.sizeOption, { size: option }) }}
        </li>
      </ul>
    </div>

    <span v-if="props.showQuickJumper" data-part="jumper" class="animal-pagination__jumper">
      {{ text.jumpPrefix }}
      <input
        data-part="jumperInput"
        class="animal-pagination__jumper-input"
        :value="jumperText"
        :disabled="props.disabled"
        inputmode="numeric"
        :aria-label="text.jumpTo"
        @input="
          jumperText = digitsOnly(($event.target as HTMLInputElement).value)
        "
        @keydown.enter="jump"
        @blur="jump"
      />
      {{ text.jumpSuffix }}
    </span>
  </nav>
</template>
