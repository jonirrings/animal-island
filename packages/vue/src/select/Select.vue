<script setup lang="ts">
import {
  computeDropdownGeometry,
  filterSelectOptions,
  isControlled,
  moveSelectActive,
  resolveSelectActive,
  type DropdownGeometry,
  type SelectOption,
} from '@animal-island/core';
import { computed, onBeforeUnmount, ref, useAttrs, watch } from 'vue';
import type { ClassValue } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import { useInstanceId } from '../internal/id.js';
import { nodeRenderer } from '../internal/render.js';
import type { SelectEmits, SelectProps } from './types.js';

defineOptions({ name: 'Select', inheritAttrs: false });

const props = withDefaults(defineProps<SelectProps>(), {
  value: undefined,
  defaultValue: '',
  placeholder: undefined,
  disabled: false,
  variant: 'default',
  allowClear: false,
  showSearch: false,
  filterOption: true,
  optionFilterProp: 'label',
  notFoundContent: undefined,
  messages: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  className: undefined,
});

const emit = defineEmits<SelectEmits>();
const attrs = useAttrs();
const text = useScopedMessages('select', () => props.messages);

/**
 * 下拉高度的粗估：每项 41px + 上下各 12px 内边距。只用于判断朝哪边展开。
 *
 * 41 取自样式包里选项的实测高度（padding 10 + 10，14px 字号的 normal 行高约 21）。
 * 母版写 44 是因为它自己的行高更高；估计值贴近实际，判档才不会在边界上偏一边。
 */
const estimateDropdownHeight = (count: number) => count * 41 + 24;

const innerValue = ref(props.defaultValue);
const controlled = computed(() => isControlled(props.value));
const currentValue = computed(() => (controlled.value ? (props.value as string) : innerValue.value));

const open = ref(false);
const activeKey = ref<string | null>(null);
const searchValue = ref<string | null>(null);
const hovered = ref(false);
const geometry = ref<DropdownGeometry>({ side: 'below', align: 'right' });

const rootRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLElement | null>(null);
const searchRef = ref<HTMLInputElement | null>(null);

const instanceId = useInstanceId('animal-select');
const listboxId = `${instanceId}-listbox`;
const optionId = (key: string) => `${instanceId}-option-${key}`;

const currentLabel = computed(
  () => props.options.find((option) => option.key === currentValue.value)?.label,
);
const displayText = computed(() => currentLabel.value ?? props.placeholder ?? text.value.placeholder);
const NotFoundNode = nodeRenderer(() => props.notFoundContent);

const filtered = computed<readonly SelectOption[]>(() => {
  if (!props.showSearch || props.filterOption === false) return props.options;
  const matcher =
    typeof props.filterOption === 'function'
      ? props.filterOption
      : (query: string, option: SelectOption) =>
          option[props.optionFilterProp].toLowerCase().includes(query.toLowerCase());
  return filterSelectOptions(props.options, searchValue.value, matcher);
});

const state = computed(() => (open.value ? 'open' : 'closed'));
const rootClass = computed<ClassValue>(() => [
  'animal-select',
  props.variant === 'game' && 'animal-select--game',
  props.className,
  attrs['class'] as ClassValue,
]);
const passedAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  return rest;
});

const showClear = computed(
  () => props.allowClear && Boolean(currentValue.value) && !props.disabled && hovered.value,
);
const comboboxA11y = computed(() => ({
  'aria-haspopup': 'listbox' as const,
  'aria-expanded': open.value,
  'aria-controls': open.value ? listboxId : undefined,
  'aria-activedescendant': open.value && activeKey.value ? optionId(activeKey.value) : undefined,
  'aria-label': props.ariaLabel,
  'aria-labelledby': props.ariaLabelledby,
}));

function focusTrigger() {
  if (props.showSearch) searchRef.value?.focus();
  else triggerRef.value?.focus();
}

function closeDropdown() {
  open.value = false;
  activeKey.value = null;
  if (searchValue.value) emit('search', '');
  searchValue.value = null;
}

function openDropdown() {
  const trigger = triggerRef.value;
  if (trigger) {
    geometry.value = computeDropdownGeometry({
      trigger: trigger.getBoundingClientRect(),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      dropdownHeight: estimateDropdownHeight(props.options.length),
      variant: props.variant,
    });
  }
  open.value = true;
}

function handleSelect(key: string) {
  if (!controlled.value) innerValue.value = key;
  emit('update:value', key);
  emit('change', key);
  closeDropdown();
  focusTrigger();
}

function handleClear(event: Event) {
  event.stopPropagation();
  if (!controlled.value) innerValue.value = '';
  emit('update:value', '');
  emit('change', '');
  emit('clear');
  focusTrigger();
}

function handleTriggerClick(event: MouseEvent) {
  if (props.disabled) return;
  // 点搜索框内部只是为了移动光标，不应该把已展开的下拉收起来。
  if (event.target === searchRef.value && open.value) return;
  if (open.value) closeDropdown();
  else openDropdown();
}

function handleSearchInput(event: Event) {
  const next = (event.target as HTMLInputElement).value;
  // 输入框此刻显示的是选中项 label 时，应把输入当作新查询词而不是追加到 label 后面。
  const label = currentLabel.value ?? '';
  const editingLabel =
    searchValue.value === null && Boolean(currentValue.value) && Boolean(label) && next.startsWith(label);
  const query = editingLabel ? next.slice(label.length) : next;
  searchValue.value = query;
  emit('search', query);
  if (!open.value) openDropdown();
}

function handleKeyDown(event: KeyboardEvent) {
  if (props.disabled) return;
  // 只接管 trigger 与搜索框：清除按钮保留自己的 Enter / Space 行为。
  if (event.target !== triggerRef.value && event.target !== searchRef.value) return;

  const { key } = event;

  if (!open.value) {
    if (key === 'Enter' || key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      openDropdown();
    }
    return;
  }

  if (key === 'Escape') {
    event.preventDefault();
    if (props.showSearch && searchValue.value) {
      searchValue.value = null;
      emit('search', '');
      return;
    }
    closeDropdown();
    focusTrigger();
  } else if (key === 'ArrowDown') {
    event.preventDefault();
    activeKey.value = moveSelectActive(filtered.value, activeKey.value, 1);
  } else if (key === 'ArrowUp') {
    event.preventDefault();
    activeKey.value = moveSelectActive(filtered.value, activeKey.value, -1);
  } else if (key === 'Home') {
    event.preventDefault();
    activeKey.value = filtered.value[0]?.key ?? null;
  } else if (key === 'End') {
    event.preventDefault();
    activeKey.value = filtered.value[filtered.value.length - 1]?.key ?? null;
  } else if (key === 'Enter' || (key === ' ' && !props.showSearch)) {
    event.preventDefault();
    if (activeKey.value && filtered.value.some((option) => option.key === activeKey.value)) {
      handleSelect(activeKey.value);
    }
  }
}

function handlePointerDown(event: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) closeDropdown();
}

watch(open, (value, _old, onCleanup) => {
  if (!value) return;
  document.addEventListener('mousedown', handlePointerDown);
  onCleanup(() => document.removeEventListener('mousedown', handlePointerDown));
});

watch([open, currentValue, filtered], () => {
  if (!open.value) return;
  activeKey.value = resolveSelectActive(filtered.value, activeKey.value, currentValue.value);
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handlePointerDown);
});
</script>

<template>
  <div
    v-bind="passedAttrs"
    ref="rootRef"
    data-part="root"
    :class="rootClass"
    :data-state="state"
    :data-disabled="disabled ? '' : undefined"
    @keydown="handleKeyDown"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
  >
    <div
      ref="triggerRef"
      data-part="trigger"
      class="animal-select__trigger"
      :role="showSearch ? undefined : 'combobox'"
      :tabindex="showSearch || disabled ? undefined : 0"
      :aria-disabled="showSearch ? undefined : disabled || undefined"
      v-bind="showSearch ? {} : comboboxA11y"
      @click="handleTriggerClick"
    >
      <input
        v-if="showSearch"
        ref="searchRef"
        data-part="search"
        class="animal-select__search"
        role="combobox"
        aria-autocomplete="list"
        :aria-disabled="disabled || undefined"
        v-bind="comboboxA11y"
        :value="open ? (searchValue ?? currentLabel ?? '') : (currentLabel ?? '')"
        :placeholder="displayText"
        :disabled="disabled"
        autocomplete="off"
        @input="handleSearchInput"
      />
      <span
        v-else
        data-part="value"
        class="animal-select__value"
        :data-placeholder="currentLabel ? undefined : ''"
      >
        {{ displayText }}
      </span>

      <button
        v-if="showClear"
        type="button"
        data-part="clear"
        class="animal-select__clear"
        :aria-label="text.clearAria"
        @click="handleClear"
        @mousedown.prevent
      >
        ×
      </button>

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

    <div
      v-if="open"
      data-part="dropdown"
      class="animal-select__dropdown"
      :data-side="geometry.side"
      :data-align="geometry.align"
      role="listbox"
      :id="listboxId"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabelledby"
    >
      <div
        v-if="filtered.length === 0"
        data-part="notFound"
        class="animal-select__not-found"
        role="option"
        aria-disabled="true"
        aria-selected="false"
      >
        <component :is="NotFoundNode" v-if="notFoundContent != null" />
        <template v-else>{{ text.notFound }}</template>
      </div>
      <template v-else>
        <div
          v-for="option in filtered"
          :key="option.key"
          :id="optionId(option.key)"
          data-part="option"
          class="animal-select__option"
          role="option"
          :aria-selected="option.key === currentValue"
          :data-selected="option.key === currentValue ? '' : undefined"
          :data-active="option.key === activeKey ? '' : undefined"
          @click="handleSelect(option.key)"
          @mouseenter="activeKey = option.key"
        >
          <span data-part="optionDot" class="animal-select__option-dot" aria-hidden="true" />
          {{ option.label }}
          <div
            v-if="option.key === currentValue"
            data-part="pill"
            class="animal-select__pill"
            aria-hidden="true"
          />
        </div>
      </template>
    </div>
  </div>
</template>
