<script setup lang="ts">
import { normalizeThumbSize } from '@animal-island/core';
import { computed } from 'vue';

import type { ScrollbarProps } from './types.js';

defineOptions({ name: 'Scrollbar' });

const props = withDefaults(defineProps<ScrollbarProps>(), {
  height: undefined,
  maxHeight: undefined,
  width: undefined,
  maxWidth: undefined,
  direction: 'vertical',
  thumbColor: undefined,
  thumbSize: 8,
  showTrack: false,
});

const size = computed(() => normalizeThumbSize(props.thumbSize));

const rootStyle = computed(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  maxHeight: typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight,
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  maxWidth: typeof props.maxWidth === 'number' ? `${props.maxWidth}px` : props.maxWidth,
  '--animal-scrollbar-thumb': props.thumbColor,
  '--animal-scrollbar-size': `${size.value}px`,
}));
</script>

<template>
  <div
    class="animal-scrollbar"
    :class="`animal-scrollbar--${direction}`"
    data-part="root"
    :data-show-track="showTrack ? '' : undefined"
    :data-hidden="size === 0 ? '' : undefined"
    :style="rootStyle"
    tabindex="0"
  >
    <slot />
  </div>
</template>
