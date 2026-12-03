<script setup lang="ts">
import { computed } from 'vue';

import type { CardProps } from './types.js';

defineOptions({ name: 'Card' });

const props = withDefaults(defineProps<CardProps>(), {
  type: 'default',
  color: 'default',
  pattern: 'none',
  hoverable: false,
});

const rootClass = computed(() => [
  'animal-card',
  `animal-card--${props.type}`,
  props.color !== 'default' && `animal-card--color-${props.color}`,
  props.pattern !== 'none' && `animal-card--pattern-${props.pattern}`,
]);
</script>

<template>
  <div :class="rootClass" data-part="root" :data-hoverable="hoverable ? '' : undefined">
    <slot />
  </div>
</template>
