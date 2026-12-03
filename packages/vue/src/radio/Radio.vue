<script setup lang="ts">
import { isControlled } from '@animal-island/core';
import { computed, nextTick, ref, useAttrs, type ComponentPublicInstance } from 'vue';

import { useInstanceId } from '../internal/id.js';
import { nodeRenderer } from '../internal/render.js';
import type { RadioEmits, RadioOption, RadioProps } from './types.js';

defineOptions({ name: 'Radio', inheritAttrs: false });

const props = withDefaults(defineProps<RadioProps>(), {
  value: undefined,
  defaultValue: undefined,
  size: 'middle',
  disabled: false,
  direction: 'horizontal',
});

const emit = defineEmits<RadioEmits>();

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const baseId = useInstanceId('animal-radio');
const inputRefs = ref<Array<HTMLInputElement | null>>([]);
const innerValue = ref<string | number | undefined>(props.defaultValue);

const checked = computed<string | number | undefined>(() =>
  isControlled(props.value) ? props.value : innerValue.value,
);

const rootClass = computed(() => [
  'animal-radio',
  `animal-radio--${props.size}`,
  props.direction === 'vertical' && 'animal-radio--vertical',
]);

const isChecked = (option: RadioOption) => checked.value === option.value;
const isDisabled = (option: RadioOption) => props.disabled || option.disabled === true;

function setInputRef(index: number, element: Element | ComponentPublicInstance | null) {
  inputRefs.value[index] = element instanceof HTMLInputElement ? element : null;
}

/** 受控值不变时浏览器已经改过原生 checked，渲染后按模型拨回（对齐 React）。 */
function syncInputs() {
  inputRefs.value.forEach((input, index) => {
    const option = props.options[index];
    if (input && option) input.checked = isChecked(option);
  });
}

function commit(option: RadioOption) {
  if (isDisabled(option)) return;
  if (!isControlled(props.value)) innerValue.value = option.value;
  emit('change', option.value);
  void nextTick(syncInputs);
}

/** 方向键在「未禁用」的选项之间移动并立即选中，两端循环。 */
function move(from: number, step: 1 | -1) {
  const enabled = props.options
    .map((option, index) => ({ option, index }))
    .filter((entry) => !isDisabled(entry.option));
  if (enabled.length === 0) return;

  const current = enabled.findIndex((entry) => entry.index === from);
  const nextIndex = current === -1 ? 0 : (current + step + enabled.length) % enabled.length;
  const target = enabled[nextIndex];
  if (!target) return;

  commit(target.option);
  inputRefs.value[target.index]?.focus();
}

function handleKeyDown(event: KeyboardEvent, index: number) {
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    event.preventDefault();
    move(index, 1);
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    event.preventDefault();
    move(index, -1);
  }
}

// roving tabindex：整组只有一个 radio 在 Tab 序列里。
// 命中的选项未禁用就用它，否则回落第一个可用项 —— 否则命中项被禁用时整组没有 Tab 停靠点。
const tabStopIndex = computed(() => {
  const matched = props.options.findIndex((option) => isChecked(option));
  if (matched !== -1 && !isDisabled(props.options[matched])) return matched;
  return props.options.findIndex((option) => !isDisabled(option));
});
const isTabStop = (index: number) => index === tabStopIndex.value;

const labelOf = (option: RadioOption) => nodeRenderer(() => option.label);
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="[rootClass, attrs.class]"
    :style="attrs.style"
    data-part="root"
    role="radiogroup"
  >
    <label
      v-for="(option, index) in options"
      :key="String(option.value)"
      data-part="item"
      class="animal-radio__item"
      :data-checked="isChecked(option) ? '' : undefined"
      :data-disabled="isDisabled(option) ? '' : undefined"
    >
      <input
        :id="`${baseId}-${index}`"
        :ref="(element) => setInputRef(index, element)"
        data-part="input"
        class="animal-radio__input"
        type="radio"
        :name="baseId"
        :checked="isChecked(option)"
        :disabled="isDisabled(option)"
        :tabindex="!isDisabled(option) && isTabStop(index) ? 0 : -1"
        @change="commit(option)"
        @keydown="handleKeyDown($event, index)"
      />
      <span data-part="dot" class="animal-radio__dot" aria-hidden="true" />
      <span data-part="label" class="animal-radio__label">
        <component :is="labelOf(option)" />
      </span>
    </label>
  </div>
</template>
