<script setup lang="ts">
import { computed } from 'vue';

import type { TitleProps } from './types.js';

defineOptions({ name: 'Title' });

const props = withDefaults(defineProps<TitleProps>(), {
  size: 'middle',
  color: 'default',
  variant: 'ribbon',
});

const tint = computed(() =>
  props.color === 'default' ? undefined : `animal-title--color-${props.color}`,
);
const rootClass = computed(() => [
  'animal-title',
  `animal-title--${props.size}`,
  `animal-title--${props.variant}`,
]);
</script>

<template>
  <span :class="rootClass" data-part="root">
    <template v-if="variant === 'layer'">
      <span data-part="layer" :class="['animal-title__layer', tint]">
        <span data-part="layerFront" class="animal-title__layer-front"><slot /></span>
      </span>
    </template>
    <template v-else-if="variant === 'tab'">
      <span data-part="tab" :class="['animal-title__tab', tint]">
        <span data-part="tabText" class="animal-title__tab-text"><slot /></span>
      </span>
    </template>
    <template v-else>
      <span data-part="ribbon" :class="['animal-title__ribbon', tint]">
        <span
          data-part="ribbonBack"
          class="animal-title__ribbon-back animal-title__ribbon-back--left"
          aria-hidden="true"
        ></span>
        <span
          data-part="ribbonBack"
          class="animal-title__ribbon-back animal-title__ribbon-back--right"
          aria-hidden="true"
        ></span>
        <span
          data-part="ribbonFold"
          class="animal-title__ribbon-fold animal-title__ribbon-fold--left"
          aria-hidden="true"
        ></span>
        <span
          data-part="ribbonFold"
          class="animal-title__ribbon-fold animal-title__ribbon-fold--right"
          aria-hidden="true"
        ></span>
        <span data-part="ribbonFront" class="animal-title__ribbon-front" aria-hidden="true"></span>
        <span data-part="ribbonText" class="animal-title__ribbon-text"><slot /></span>
      </span>
    </template>
  </span>
</template>
