<script setup lang="ts">
import { computed } from 'vue';

import type { SkeletonButtonProps } from './types.js';

defineOptions({ name: 'SkeletonButton' });

const props = withDefaults(defineProps<SkeletonButtonProps>(), {
  size: 'middle',
  active: true,
});

const BTN_SIZE = {
  small: { width: 80, height: 32 },
  middle: { width: 100, height: 45 },
  large: { width: 130, height: 48 },
} as const;

const dim = computed(() => BTN_SIZE[props.size]);
</script>

<template>
  <div
    class="animal-skeleton animal-skeleton--btn"
    data-part="root"
    :data-active="active ? '' : undefined"
    :style="{ width: `${dim.width}px`, height: `${dim.height}px`, borderRadius: '50px' }"
    aria-hidden="true"
  />
</template>
