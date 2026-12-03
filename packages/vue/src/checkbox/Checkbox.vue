<script setup lang="ts">
import { isControlled } from '@animal-island/core';
import { computed, nextTick, ref, useAttrs, type ComponentPublicInstance } from 'vue';

import { useInstanceId } from '../internal/id.js';
import { nodeRenderer } from '../internal/render.js';
import type { CheckboxEmits, CheckboxOption, CheckboxProps } from './types.js';

defineOptions({ name: 'Checkbox', inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxProps>(), {
  defaultValue: () => [],
  size: 'middle',
  disabled: false,
  direction: 'horizontal',
});

const emit = defineEmits<CheckboxEmits>();

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const baseId = useInstanceId('animal-checkbox');
const inputRefs = ref<Array<HTMLInputElement | null>>([]);
const innerValue = ref<Array<string | number>>([...props.defaultValue]);

const checked = computed<Array<string | number>>(() =>
  isControlled(props.value) ? props.value : innerValue.value,
);

const rootClass = computed(() => [
  'animal-checkbox',
  `animal-checkbox--${props.size}`,
  props.direction === 'vertical' && 'animal-checkbox--vertical',
]);

const isChecked = (option: CheckboxOption) => checked.value.includes(option.value);
const isDisabled = (option: CheckboxOption) => props.disabled || option.disabled === true;
const inputId = (index: number) => `${baseId}-${index}`;

function setInputRef(index: number, element: Element | ComponentPublicInstance | null) {
  inputRefs.value[index] = element instanceof HTMLInputElement ? element : null;
}

/**
 * 受控模式下父级不接新值时，浏览器已经改过原生 checked，而 Vue 不会重写未变化的 prop。
 * 这里在渲染后按模型拨回，行为对齐 React 的受控状态恢复。
 */
function syncInputs() {
  inputRefs.value.forEach((input, index) => {
    const option = props.options[index];
    if (input && option) input.checked = isChecked(option);
  });
}

function toggle(option: CheckboxOption) {
  if (isDisabled(option)) return;

  const next = isChecked(option)
    ? checked.value.filter((item) => item !== option.value)
    : [...checked.value, option.value];

  if (!isControlled(props.value)) innerValue.value = next;
  emit('change', next);
  void nextTick(syncInputs);
}

const labelOf = (option: CheckboxOption) => nodeRenderer(() => option.label);
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="[rootClass, attrs.class]"
    :style="attrs.style"
    data-part="root"
    role="group"
  >
    <label
      v-for="(option, index) in options"
      :key="String(option.value)"
      data-part="item"
      class="animal-checkbox__item"
      :for="inputId(index)"
      :data-checked="isChecked(option) ? '' : undefined"
      :data-disabled="isDisabled(option) ? '' : undefined"
    >
      <span data-part="box" class="animal-checkbox__box">
        <input
          :id="inputId(index)"
          :ref="(element) => setInputRef(index, element)"
          data-part="input"
          class="animal-checkbox__input"
          type="checkbox"
          :checked="isChecked(option)"
          :disabled="isDisabled(option)"
          @change="toggle(option)"
        />
        <svg
          data-part="mark"
          class="animal-checkbox__mark"
          aria-hidden="true"
          viewBox="0 0 15 14"
          fill="none"
        >
          <path d="M2 8.36364L6.23077 12L13 2" />
        </svg>
      </span>
      <span data-part="label" class="animal-checkbox__label">
        <component :is="labelOf(option)" />
      </span>
    </label>
  </div>
</template>
