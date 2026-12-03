<script setup lang="ts">
import { fitsSquare, toNumeric } from '@animal-island/core';
import { computed, useAttrs, useSlots, type VNodeChild } from 'vue';

import { nodeRenderer } from '../internal/render.js';
import type { BadgeProps, BadgeSlots } from './types.js';

defineOptions({ name: 'Badge', inheritAttrs: false });

const props = withDefaults(defineProps<BadgeProps>(), {
  count: undefined,
  overflowCount: 99,
  showZero: false,
  dot: false,
  size: 'medium',
  color: 'app-red',
  title: undefined,
});

defineSlots<BadgeSlots>();

const attrs = useAttrs();
const slots = useSlots();

const numeric = computed(() => toNumeric(props.count));
// 封顶只对纯数字生效，100 → "99+"
const displayCount = computed(() =>
  numeric.value !== null && numeric.value > props.overflowCount
    ? `${props.overflowCount}+`
    : props.count,
);
const isZero = computed(() => displayCount.value === 0 || displayCount.value === '0');
const showAsDot = computed(() => props.dot && !isZero.value);
const hasCountSlot = computed(() => Boolean(slots['count']));
// 空字符串（含纯空白）与 null / undefined 一样视为无内容
const isEmpty = computed(
  () =>
    props.count === undefined ||
    props.count === null ||
    (typeof props.count === 'string' && props.count.trim() === ''),
);
const isHidden = computed(
  () =>
    !showAsDot.value &&
    (hasCountSlot.value ? false : isEmpty.value || (isZero.value && !props.showZero)),
);
// 不传默认插槽即独立使用：角标不再相对某元素定位
const isStandalone = computed(() => !slots['default']);

const indicatorTitle = computed(() => {
  if (props.title !== undefined && props.title !== null) return props.title;
  if (showAsDot.value || hasCountSlot.value) return undefined;
  if (typeof props.count === 'number' || typeof props.count === 'string') return String(props.count);
  return undefined;
});

// title 由角标自己消费，不落到根元素上，避免出现两个 tooltip
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['title'];
  return rest;
});

// 渲染封顶后的值，而不是原始 count（100 要显示成 99+）
const CountNode = nodeRenderer(() => displayCount.value as VNodeChild);
</script>

<template>
  <span
    v-bind="rootAttrs"
    class="animal-badge"
    data-part="root"
    :data-standalone="isStandalone ? '' : undefined"
  >
    <slot />
    <sup
      v-if="!isHidden"
      class="animal-badge__indicator"
      :class="[
        `animal-badge--${size}`,
        fitsSquare(displayCount) && 'animal-badge--circle',
        `animal-badge--color-${color}`,
      ]"
      data-part="indicator"
      :data-dot="showAsDot ? '' : undefined"
      :title="indicatorTitle"
    >
      <template v-if="!showAsDot">
        <slot name="count">
          <component :is="CountNode" />
        </slot>
      </template>
    </sup>
  </span>
</template>
