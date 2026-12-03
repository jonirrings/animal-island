<script setup lang="ts">
import { computed } from 'vue';

import type { SkeletonInputProps } from './types.js';

defineOptions({ name: 'SkeletonInput' });

const props = withDefaults(defineProps<SkeletonInputProps>(), {
  size: 'middle',
  active: true,
});

const INPUT_SIZE = {
  small: { width: 160, height: 32 },
  middle: { width: 200, height: 40 },
  large: { width: 240, height: 48 },
} as const;

const dim = computed(() => INPUT_SIZE[props.size]);
</script>

<template>
  <div
    class="animal-skeleton animal-skeleton--input"
    data-part="root"
    :data-active="active ? '' : undefined"
    :style="{ width: `${dim.width}px`, height: `${dim.height}px`, borderRadius: '50px' }"
    aria-hidden="true"
  />
</template>
