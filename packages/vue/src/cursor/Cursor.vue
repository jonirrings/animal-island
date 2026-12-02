<script setup lang="ts">
import { computed } from 'vue';

import type { CursorProps } from './types.js';

defineOptions({ name: 'Cursor' });

const props = withDefaults(defineProps<CursorProps>(), {
  type: 'default',
  forceAll: true,
});

/**
 * 只输出 `animal-cursor*` 类名与 CSS 变量，样式在
 * `@animal-island/styles/components/cursor.css`。组件包不引样式（§4.1）。
 */
const rootClass = computed(() => [
  'animal-cursor',
  props.forceAll ? 'animal-cursor--force' : 'animal-cursor--scoped',
  props.type === 'raindrop' && 'animal-cursor--raindrop',
]);
</script>

<template>
  <div :class="rootClass" data-part="root">
    <slot />
  </div>
</template>
