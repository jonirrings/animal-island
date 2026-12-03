<script setup lang="ts">
import { computed } from 'vue';

import type { SkeletonAvatarProps } from './types.js';

defineOptions({ name: 'SkeletonAvatar' });

const props = withDefaults(defineProps<SkeletonAvatarProps>(), {
  size: 'middle',
  shape: 'circle',
  active: true,
});

const AVATAR_SIZE = { small: 32, middle: 44, large: 56 } as const;

const px = computed(() => AVATAR_SIZE[props.size]);
</script>

<template>
  <div
    class="animal-skeleton animal-skeleton--avatar"
    data-part="root"
    :data-active="active ? '' : undefined"
    :data-shape="shape === 'square' ? '' : undefined"
    :style="{
      width: `${px}px`,
      height: `${px}px`,
      borderRadius: shape === 'circle' ? '50%' : '12px',
    }"
    aria-hidden="true"
  />
</template>
