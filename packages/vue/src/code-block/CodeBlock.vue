<script setup lang="ts">
import { codeSegments, copyToClipboard, type CopyStatus } from '@animal-island/core';
import { computed, onBeforeUnmount, ref, useAttrs } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { CodeBlockEmits, CodeBlockProps } from './types.js';

defineOptions({ name: 'CodeBlock', inheritAttrs: false });

const props = withDefaults(defineProps<CodeBlockProps>(), {
  copyable: true,
  messages: undefined,
});

const emit = defineEmits<CodeBlockEmits>();

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const text = useScopedMessages('code-block', () => props.messages);

/** 复制状态停留时长（ms），到时自动回到 idle。 */
const RESET_DELAY = 2_000;

const status = ref<CopyStatus>('idle');
let timer: ReturnType<typeof setTimeout> | undefined;

const highlighted = computed(() => codeSegments(props.code));

const label = computed(() =>
  status.value === 'copied'
    ? text.value.copiedAria
    : status.value === 'error'
      ? text.value.copyFailedAria
      : text.value.copyAria,
);

const buttonText = computed(() =>
  status.value === 'copied'
    ? text.value.copied
    : status.value === 'error'
      ? text.value.copyFailed
      : text.value.copy,
);

async function handleCopy() {
  if (timer) clearTimeout(timer);
  try {
    await copyToClipboard(props.code);
    status.value = 'copied';
    emit('copy', props.code);
  } catch {
    status.value = 'error';
  }
  timer = setTimeout(() => {
    status.value = 'idle';
  }, RESET_DELAY);
}

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
});
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="['animal-code-block', attrs.class]"
    :style="attrs.style"
    data-part="root"
    :data-copy-state="status"
    :data-language="highlighted.language"
    :data-copyable="copyable ? '' : undefined"
  >
    <pre data-part="pre" class="animal-code-block__pre"><span
      v-for="(segment, index) in highlighted.segments"
      :key="index"
      v-bind="
        segment.tokenized
          ? {
              'data-part': 'token',
              'data-token-italic': segment.italic ? '' : undefined,
              class: 'animal-code-block__token',
            }
          : {}
      "
      :style="{
        color: segment.color,
        fontStyle: segment.italic ? 'italic' : undefined,
        fontWeight: segment.italic ? 400 : undefined,
      }"
    >{{ segment.text }}</span></pre>
    <button
      v-if="copyable"
      type="button"
      data-part="copy"
      class="animal-code-block__copy"
      :aria-label="label"
      @click="handleCopy"
    >
      {{ buttonText }}
    </button>
  </div>
</template>
