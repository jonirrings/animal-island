<script setup lang="ts">
import { DonutIcon } from '@animal-island/vue-icons';
import { computed } from 'vue';

import { nodeRenderer } from '../internal/render.js';
import type { ButtonProps } from './types.js';

defineOptions({ name: 'Button' });

const props = withDefaults(defineProps<ButtonProps>(), {
  type: 'default',
  size: 'middle',
  danger: false,
  ghost: false,
  block: false,
  loading: false,
  disabled: false,
  htmlType: 'button',
});

/**
 * 类名顺序固定为 type → size → danger → ghost → block（契约 button.ts）。
 * 使用方的 class 由 Vue 的属性透传追加在最后。
 */
const rootClass = computed(() => [
  'animal-btn',
  `animal-btn--${props.type}`,
  `animal-btn--${props.size}`,
  props.danger && 'animal-btn--danger',
  props.ghost && 'animal-btn--ghost',
  props.block && 'animal-btn--block',
]);

const IconNode = nodeRenderer(() => props.icon);
</script>

<template>
  <button
    :type="htmlType"
    :disabled="disabled"
    :class="rootClass"
    data-part="root"
    :data-loading="loading ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
  >
    <span v-if="loading" class="animal-btn__icon" data-part="loadingIcon" aria-hidden="true">
      <DonutIcon :size="28" class="animal-btn__loading-icon" />
    </span>
    <span v-else-if="icon != null" class="animal-btn__icon" data-part="icon">
      <component :is="IconNode" />
    </span>
    <span v-if="$slots['default']" class="animal-btn__label" data-part="label">
      <slot />
    </span>
  </button>
</template>
