<script setup lang="ts">
import { computed } from 'vue';

import type { SkeletonProps } from './types.js';

defineOptions({ name: 'Skeleton' });

const props = withDefaults(defineProps<SkeletonProps>(), {
  loading: true,
  variant: 'text',
  active: true,
  rows: 3,
  width: undefined,
  rowWidths: undefined,
  widthValue: undefined,
  heightValue: undefined,
});

defineSlots<{ default?: () => unknown }>();

const DEFAULT_PARAGRAPH_WIDTHS = ['100%', '92%', '84%', '76%', '68%'];

const toCss = (value: number | string | undefined, fallback: number | string) => {
  const actual = value ?? fallback;
  return typeof actual === 'number' ? `${actual}px` : actual;
};

const sizeStyle = computed(() => {
  if (props.variant === 'paragraph') return undefined;
  if (props.variant === 'circle') {
    const size = toCss(props.widthValue ?? props.heightValue, 44);
    return { width: size, height: size };
  }
  if (props.variant === 'rect') {
    return { width: toCss(props.widthValue, '100%'), height: toCss(props.heightValue, 120) };
  }
  return { width: toCss(props.width, '100%'), height: toCss(props.heightValue, 16) };
});

const paragraphWidths = computed(() => {
  const widths =
    Array.isArray(props.rowWidths) && props.rowWidths.length > 0
      ? props.rowWidths
      : DEFAULT_PARAGRAPH_WIDTHS;
  const count = Math.max(1, props.rows);
  return Array.from({ length: count }, (_, index) =>
    toCss(widths[index] ?? widths[widths.length - 1], '100%'),
  );
});
</script>

<template>
  <template v-if="!loading">
    <slot v-if="$slots['default']" />
  </template>

  <div
    v-else
    class="animal-skeleton"
    :class="`animal-skeleton--${variant}`"
    data-part="root"
    :data-active="active ? '' : undefined"
    :style="sizeStyle"
    aria-hidden="true"
  >
    <div
      v-for="(lineWidth, index) in variant === 'paragraph' ? paragraphWidths : []"
      :key="index"
      class="animal-skeleton__line"
      data-part="line"
      :style="{ width: lineWidth }"
    />
  </div>
</template>
