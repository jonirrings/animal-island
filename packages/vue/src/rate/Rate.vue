<script setup lang="ts">
import { isControlled } from '@animal-island/core';
import { StarIcon } from '@animal-island/vue-icons';
import { computed, nextTick, ref, useAttrs, type ComponentPublicInstance } from 'vue';

import type { RateEmits, RateProps } from './types.js';

defineOptions({ name: 'Rate', inheritAttrs: false });

const props = withDefaults(defineProps<RateProps>(), {
  defaultValue: 0,
  count: 5,
  size: 'middle',
  readonly: false,
  allowClear: true,
});

const emit = defineEmits<RateEmits>();

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

/** 把任意评分夹取成 [0, count] 的整数：小数就近取整，超出范围直接夹取。 */
const toStarCount = (value: number, count: number) =>
  Math.min(count, Math.max(0, Math.round(value)));

const innerValue = ref(toStarCount(props.defaultValue, props.count));
const hoverValue = ref(0);
const inputRefs = ref<Array<HTMLInputElement | null>>([]);

const checked = computed(() =>
  toStarCount(isControlled(props.value) ? props.value : innerValue.value, props.count),
);

// 悬停只影响视觉，鼠标离开或键盘调整后回到已提交值。
const visible = computed(() => (hoverValue.value > 0 ? hoverValue.value : checked.value));

const rootClass = computed(() => ['animal-rate', `animal-rate--${props.size}`]);

function setInputRef(index: number, element: Element | ComponentPublicInstance | null) {
  inputRefs.value[index] = element instanceof HTMLInputElement ? element : null;
}

/** 受控值不变时浏览器已经改过原生 checked，渲染后按模型拨回（对齐 React）。 */
function syncInputs() {
  inputRefs.value.forEach((input, index) => {
    if (input) input.checked = checked.value === index + 1;
  });
}

function commit(next: number) {
  if (props.readonly) return;

  const clamped = toStarCount(next, props.count);
  if (!isControlled(props.value)) innerValue.value = clamped;
  emit('change', clamped);
  void nextTick(syncInputs);
}

/** 再次点击同一颗星归零；键盘方向键不归零（下限 1）。 */
function handleStarClick(starValue: number) {
  if (props.readonly) return;
  if (props.allowClear && checked.value === starValue) commit(0);
}

function handleKeyDown(event: KeyboardEvent) {
  if (props.readonly) return;

  let next: number | null = null;
  if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
    next = Math.min(props.count, checked.value + 1);
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
    next = Math.max(1, checked.value - 1);
  } else if (event.key === 'Home') {
    next = 1;
  } else if (event.key === 'End') {
    next = props.count;
  }
  if (next === null) return;

  event.preventDefault();
  hoverValue.value = 0;
  commit(next);
  inputRefs.value[next - 1]?.focus();
}

function handleMouseEnter(starValue: number) {
  if (props.readonly) return;
  hoverValue.value = starValue;
}

function handleMouseLeave() {
  hoverValue.value = 0;
}

// 未评分时第一颗星在 Tab 序列里。
const isTabStop = (index: number, starValue: number) =>
  checked.value > 0 ? checked.value === starValue : index === 0;
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="[rootClass, attrs.class]"
    :style="attrs.style"
    data-part="root"
    role="radiogroup"
    :aria-readonly="readonly || undefined"
    :data-readonly="readonly ? '' : undefined"
    @keydown="handleKeyDown"
    @mouseleave="handleMouseLeave"
  >
    <label
      v-for="(starValue, index) in count"
      :key="starValue"
      data-part="item"
      class="animal-rate__item"
      :data-active="index < visible ? '' : undefined"
      @mouseenter="handleMouseEnter(starValue)"
    >
      <input
        :ref="(element) => setInputRef(index, element)"
        data-part="input"
        class="animal-rate__input"
        type="radio"
        :checked="checked === starValue"
        :disabled="readonly"
        :tabindex="!readonly && isTabStop(index, starValue) ? 0 : -1"
        :aria-label="`${starValue} 星`"
        @change="commit(starValue)"
        @click="handleStarClick(starValue)"
      />
      <span data-part="star" class="animal-rate__star" aria-hidden="true">
        <StarIcon class="animal-rate__icon" aria-hidden="true" />
      </span>
    </label>
  </div>
</template>
