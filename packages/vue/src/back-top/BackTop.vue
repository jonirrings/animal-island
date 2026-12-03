<script setup lang="ts">
import { getScrollTop, scrollToTop, type ScrollTarget } from '@animal-island/core';
import { RocketIcon } from '@animal-island/vue-icons';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { BackTopEmits, BackTopProps } from './types.js';

defineOptions({ name: 'BackTop', inheritAttrs: false });

const props = withDefaults(defineProps<BackTopProps>(), {
  target: undefined,
  visibilityHeight: 400,
  duration: 300,
  messages: undefined,
});

const emit = defineEmits<BackTopEmits>();

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const text = useScopedMessages('back-top', () => props.messages);

/** SSR 首屏保持隐藏；挂载后才读取真实滚动位置。 */
const visible = ref(false);

/** 挂载时解析出的滚动容器，卸载时按同一个对象解绑。 */
let element: ScrollTarget | undefined;
let cancelScroll: (() => void) | null = null;

function resolveTarget(): ScrollTarget {
  return props.target?.() ?? window;
}

function sync() {
  const target = element ?? resolveTarget();
  visible.value = getScrollTop(target) > props.visibilityHeight;
}

function handleClick(event: MouseEvent) {
  cancelScroll?.();
  cancelScroll = scrollToTop(resolveTarget(), { duration: props.duration });
  emit('click', event);
}

onMounted(() => {
  element = resolveTarget();
  sync();
  element.addEventListener('scroll', sync, { passive: true });
});

onBeforeUnmount(() => {
  element?.removeEventListener('scroll', sync);
  element = undefined;
  cancelScroll?.();
  cancelScroll = null;
});
</script>

<template>
  <button
    v-bind="rootAttrs"
    :class="['animal-back-top', attrs.class]"
    :style="attrs.style"
    data-part="root"
    type="button"
    :aria-label="text.ariaLabel"
    :data-visible="visible ? '' : undefined"
    @click="handleClick"
  >
    <!-- icon 是稳定的盒子，图标填满它，不依赖图标包内部渲染细节。 -->
    <span data-part="icon" class="animal-back-top__icon" aria-hidden="true">
      <RocketIcon :size="64" />
    </span>
  </button>
</template>
