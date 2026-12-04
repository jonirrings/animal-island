<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, watch } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import { bodyScrollLock } from '../internal/scroller.js';
import type { ImageEmits, ImageProps } from './types.js';

defineOptions({ name: 'Image', inheritAttrs: false });

const props = withDefaults(defineProps<ImageProps>(), {
  alt: '',
  width: undefined,
  height: undefined,
  color: 'white',
  variant: 'default',
  stampYear: undefined,
  lazy: false,
  preview: true,
  messages: undefined,
});

const emit = defineEmits<ImageEmits>();

const text = useScopedMessages('image', () => props.messages);

const attrs = useAttrs();

/** 透传给 <img> 的原生属性：class / style 已手动合并到相框。 */
const imgAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  delete rest['onKeydown'];
  return rest;
});

const failed = ref(false);
const loaded = ref(false);
const previewOpen = ref(false);
const closeRef = ref<HTMLButtonElement | null>(null);
let lastFocused: HTMLElement | null = null;

watch(
  () => props.src,
  () => {
    failed.value = false;
    loaded.value = false;
  },
);

function handleLoad(event: Event) {
  loaded.value = true;
  emit('load', event);
}

function handleError(event: Event) {
  failed.value = true;
  loaded.value = true;
  emit('error', event);
}

watch(previewOpen, (open, _old, onCleanup) => {
  if (!open) {
    lastFocused?.focus();
    lastFocused = null;
    return;
  }

  void nextTick(() => closeRef.value?.focus());
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      previewOpen.value = false;
    } else if (event.key === 'Tab') {
      event.preventDefault();
      closeRef.value?.focus();
    }
  };
  document.addEventListener('keydown', handleKeyDown);
  bodyScrollLock.lock();
  onCleanup(() => {
    document.removeEventListener('keydown', handleKeyDown);
    bodyScrollLock.unlock();
  });
});

onBeforeUnmount(() => {
  if (previewOpen.value) bodyScrollLock.unlock();
});

function openPreview() {
  lastFocused = document.activeElement as HTMLElement | null;
  previewOpen.value = true;
}

const frameStyle = computed(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  ...((attrs.style as Record<string, string> | undefined) ?? {}),
}));

const frameClass = computed(() => [
  'animal-image',
  `animal-image--${props.variant}`,
  props.variant === 'bordered' && props.color !== 'white' ? `animal-image--${props.color}` : undefined,
  (attrs.class as string | undefined) ?? undefined,
]);

const errorClass = computed(() => [
  'animal-image',
  props.variant === 'bordered' && props.color !== 'white' ? `animal-image--${props.color}` : undefined,
  (attrs.class as string | undefined) ?? undefined,
]);
</script>

<template>
  <span
    v-if="failed"
    data-part="root"
    data-error=""
    role="img"
    :aria-label="props.alt || text.errorText"
    :class="errorClass"
    :style="frameStyle"
  >
    <svg
      data-part="errorIcon"
      class="animal-image__error-icon"
      viewBox="0 0 24 24"
      width="32"
      height="32"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"
      />
    </svg>
    <span data-part="errorText" class="animal-image__error-text">{{ text.errorText }}</span>
  </span>

  <template v-else>
    <button
      v-if="props.preview"
      type="button"
      data-part="root"
      data-previewable=""
      :data-loaded="loaded ? '' : undefined"
      :class="frameClass"
      :style="frameStyle"
      @click="openPreview"
    >
      <img
        v-bind="imgAttrs"
        data-part="img"
        class="animal-image__img"
        :src="props.src"
        :alt="props.alt"
        :loading="props.lazy ? 'lazy' : undefined"
        @load="handleLoad"
        @error="handleError"
      />
      <span
        v-if="props.variant === 'stamp' && props.stampYear"
        data-part="stampYear"
        class="animal-image__stamp-year"
      >
        {{ props.stampYear }}
      </span>
    </button>

    <span
      v-else
      data-part="root"
      :data-loaded="loaded ? '' : undefined"
      :class="frameClass"
      :style="frameStyle"
    >
      <img
        v-bind="imgAttrs"
        data-part="img"
        class="animal-image__img"
        :src="props.src"
        :alt="props.alt"
        :loading="props.lazy ? 'lazy' : undefined"
        @load="handleLoad"
        @error="handleError"
      />
      <span
        v-if="props.variant === 'stamp' && props.stampYear"
        data-part="stampYear"
        class="animal-image__stamp-year"
      >
        {{ props.stampYear }}
      </span>
    </span>

    <!--
      v-if 挂在 Teleport 上，不挂在它唯一的子节点上：
      子节点为假时，服务端在 start / end 标记之间不输出任何内容，客户端水合却期待
      一个注释占位，于是每次挂载都报 hydrate mismatch。Modal / Drawer 的 Teleport
      本来就是这个写法，这里对齐。
    -->
    <Teleport v-if="previewOpen" to="body">
      <div
        data-part="mask"
        data-open=""
        class="animal-image__mask"
        @click="previewOpen = false"
      >
        <div
          data-part="dialog"
          class="animal-image__dialog"
          role="dialog"
          aria-modal="true"
          :aria-label="
            props.alt ? text.previewAriaAlt.replace('{alt}', props.alt) : text.previewAria
          "
          @click.stop
        >
          <button
            ref="closeRef"
            type="button"
            data-part="close"
            class="animal-image__close"
            :aria-label="text.closeAria"
            @click="previewOpen = false"
          >
            <span data-part="closeMark" class="animal-image__close-mark" />
          </button>
          <img
            data-part="previewImg"
            class="animal-image__preview-img"
            :src="props.src"
            :alt="props.alt"
          />
        </div>
      </div>
    </Teleport>
  </template>
</template>
