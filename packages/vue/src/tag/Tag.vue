<script setup lang="ts">
import { computed, getCurrentInstance, useAttrs } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { TagEmits, TagProps } from './types.js';

defineOptions({ name: 'Tag', inheritAttrs: false });

const props = withDefaults(defineProps<TagProps>(), {
  size: 'medium',
  variant: 'soft',
  color: 'default',
  closable: false,
  disabled: false,
  messages: undefined,
});

const emit = defineEmits<TagEmits>();
const attrs = useAttrs();
const instance = getCurrentInstance();

const text = useScopedMessages('tag', () => props.messages);

// Vue 把 onClick 收进 emit 监听器，不在 attrs 里；要判断「是否可点击」只能看 vnode props。
const hasClickListener = computed(
  () => Boolean((instance?.vnode.props as Record<string, unknown> | undefined)?.['onClick']),
);
const interactive = computed(() => hasClickListener.value && !props.disabled);

const rootClass = computed(() => [
  'animal-tag',
  `animal-tag--${props.size}`,
  `animal-tag--${props.variant}`,
  props.color !== 'default' && `animal-tag--color-${props.color}`,
]);

const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

function handleClick(event: MouseEvent) {
  if (props.disabled) return;
  emit('click', event);
}

function handleKeydown(event: KeyboardEvent) {
  if (!interactive.value) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    emit('click', event as unknown as MouseEvent);
  }
}

function handleClose(event: MouseEvent) {
  event.stopPropagation();
  if (props.disabled) return;
  emit('close', event);
}
</script>

<template>
  <span
    v-bind="rootAttrs"
    :class="[rootClass, attrs.class]"
    :style="attrs.style"
    data-part="root"
    :data-disabled="disabled ? '' : undefined"
    :data-interactive="interactive ? '' : undefined"
    :role="interactive ? 'button' : undefined"
    :tabindex="interactive ? 0 : undefined"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <span data-part="text" class="animal-tag__text">
      <slot v-if="$slots['default']" />
    </span>
    <button
      v-if="closable"
      type="button"
      data-part="close"
      class="animal-tag__close"
      :aria-label="text.closeAria"
      :disabled="disabled"
      @click="handleClose"
    >
      ×
    </button>
  </span>
</template>
