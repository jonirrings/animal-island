<script setup lang="ts">
import { computed } from 'vue';

import type { BackgroundProps, BackgroundType } from './types.js';

defineOptions({ name: 'Background' });

const props = withDefaults(defineProps<BackgroundProps>(), {
  type: 'default',
});

const SCENE_TYPES = new Set<BackgroundType>(['sweet-corner', 'coffee-break']);

const scene = computed(() => (SCENE_TYPES.has(props.type) ? props.type : undefined));
</script>

<template>
  <div
    class="animal-background"
    :class="`animal-background--${type}`"
    data-part="root"
    :data-scene="scene"
  >
    <slot />
  </div>
</template>
