<script setup lang="ts">
import { focusInto, trapTabKey } from '@animal-island/core';
import { computed, onBeforeUnmount, ref, useAttrs, watch } from 'vue';
import type { ClassValue, StyleValue } from 'vue';

import Button from '../button/Button.vue';
import Cursor from '../cursor/Cursor.vue';
import { useEnvironment, useScopedMessages } from '../internal/environment.js';
import { useInstanceId } from '../internal/id.js';
import { nodeRenderer } from '../internal/render.js';
import { bodyScrollLock } from '../internal/scroller.js';
import Typewriter from '../typewriter/Typewriter.js';
import type { ModalEmits, ModalProps } from './types.js';

defineOptions({ name: 'Modal', inheritAttrs: false });

const props = withDefaults(defineProps<ModalProps>(), {
  variant: 'game',
  width: 520,
  maskClosable: true,
  typeSpeed: 80,
  typewriter: true,
});

const emit = defineEmits<ModalEmits>();
const attrs = useAttrs();

const environment = useEnvironment();
const text = useScopedMessages('modal', () => props.messages);

/** SSR 时 document 不存在，Modal 不渲染任何内容（包括 Teleport）。 */
const isServer = typeof document === 'undefined';

const instanceId = useInstanceId('animal-modal');
const titleId = `${instanceId}-title`;
const bodyId = `${instanceId}-body`;

const playKey = ref(0);
const dialogRef = ref<HTMLElement | null>(null);
let previouslyFocused: HTMLElement | null = null;
let focusTimer: number | null = null;
let holdingLock = false;

/**
 * 挂载点来自 EnvironmentProvider；缺省为 document.body。
 * 服务端不会渲染 Teleport，所以这里可以安全地回退到 'body'。
 */
const teleportTarget = computed<HTMLElement | string>(() => {
  const container = environment.value.container;
  if (container) return container;
  return typeof document === 'undefined' ? 'body' : document.body;
});

const rootClass = computed<ClassValue>(() => [
  'animal-modal',
  props.variant === 'game' && 'animal-modal--game',
  attrs['class'] as ClassValue,
]);

// 内部动态几何先写，使用方 style 后写，逐个属性覆盖（§6.7 第 2 条）。
const rootStyle = computed<StyleValue>(() => [
  { width: typeof props.width === 'number' ? `${props.width}px` : props.width },
  attrs['style'] as StyleValue,
]);

// footer 三态：不传 = 默认取消/确定；null = 不渲染；节点或 #footer 插槽 = 自定义。
const footerVisible = computed(() => props.footer !== null);
const customFooter = computed(() => props.footer !== undefined && props.footer !== null);

const TitleNode = nodeRenderer(() => props.title);
const FooterNode = nodeRenderer(() => props.footer);

function requestClose() {
  emit('update:open', false);
  emit('close');
}

function emitOk() {
  emit('ok');
}

function handleMaskClick() {
  if (props.maskClosable) requestClose();
}

function handleContentClick(event: MouseEvent) {
  // 内部行为：阻止冒泡到遮罩，否则点弹窗内容会触发关闭。
  event.stopPropagation();
  props.onClick?.(event);
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    requestClose();
    return;
  }
  trapTabKey(event, { getRoot: () => dialogRef.value });
}

function release() {
  if (focusTimer !== null) {
    window.clearTimeout(focusTimer);
    focusTimer = null;
  }
  if (!isServer) document.removeEventListener('keydown', handleKeydown);
  if (holdingLock) {
    bodyScrollLock.unlock();
    holdingLock = false;
  }
  const target = previouslyFocused;
  previouslyFocused = null;
  target?.focus?.();
}

function acquire() {
  if (isServer) return;

  previouslyFocused = (document.activeElement as HTMLElement | null) ?? null;
  bodyScrollLock.lock();
  holdingLock = true;
  playKey.value += 1;
  document.addEventListener('keydown', handleKeydown);

  focusTimer = window.setTimeout(() => {
    focusTimer = null;
    focusInto(dialogRef.value);
  }, 0);
}

watch(
  () => props.open,
  (open) => {
    if (open) acquire();
    else release();
  },
  { immediate: true, flush: 'post' },
);

onBeforeUnmount(release);
</script>

<template>
  <Teleport v-if="open && !isServer" :to="teleportTarget">
    <Cursor>
      <div
        class="animal-modal__mask"
        data-part="mask"
        :style="maskStyle"
        @click="handleMaskClick"
      >
        <div
          ref="dialogRef"
          :class="rootClass"
          :style="rootStyle"
          data-part="root"
          data-state="open"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title != null ? titleId : undefined"
          :aria-describedby="bodyId"
          tabindex="-1"
          @click="handleContentClick"
        >
          <svg v-if="variant === 'game'" class="animal-modal__svg-defs" aria-hidden="true">
            <clipPath id="animal-modal-clip" clipPathUnits="objectBoundingBox">
              <path
                d="M0.501,0.005 L0.523,0.005 L0.549,0.006 C0.704,0.01,0.796,0.017,0.825,0.027 L0.827,0.028 C0.872,0.045,0.939,0.044,0.978,0.17 C1,0.254,1,0.365,0.99,0.505 L0.988,0.513 C0.979,0.558,0.971,0.598,0.965,0.633 C0.956,0.689,0.979,0.77,0.964,0.865 C0.953,0.928,0.921,0.966,0.869,0.979 C0.821,0.986,0.773,0.992,0.726,0.995 L0.712,0.996 L0.694,0.997 C0.648,1,0.586,1,0.507,1 L0.501,1 L0.464,1 C0.385,1,0.325,0.998,0.283,0.995 C0.234,0.992,0.184,0.987,0.133,0.979 C0.081,0.966,0.05,0.928,0.039,0.865 C0.023,0.77,0.047,0.689,0.037,0.633 C0.031,0.595,0.023,0.552,0.013,0.505 C-0.006,0.365,-0.002,0.254,0.024,0.17 C0.064,0.045,0.13,0.045,0.174,0.028 L0.175,0.028 C0.204,0.017,0.303,0.009,0.474,0.005 L0.501,0.005"
              />
            </clipPath>
          </svg>
          <div
            :class="['animal-modal__body', variant === 'game' && 'animal-modal__body--game']"
            data-part="body"
          >
            <div v-if="title != null" class="animal-modal__header" data-part="header">
              <div :id="titleId" class="animal-modal__title" data-part="title">
                <component :is="TitleNode" />
              </div>
            </div>
            <div :id="bodyId" class="animal-modal__content" data-part="content">
              <Typewriter v-if="typewriter" :speed="typeSpeed" :trigger="playKey">
                <slot />
              </Typewriter>
              <slot v-else />
            </div>
            <div v-if="footerVisible" class="animal-modal__footer" data-part="footer">
              <slot name="footer">
                <template v-if="customFooter">
                  <component :is="FooterNode" />
                </template>
                <template v-else>
                  <Button type="primary" @click="requestClose">{{ text.cancel }}</Button>
                  <Button type="primary" @click="emitOk">{{ text.confirm }}</Button>
                </template>
              </slot>
            </div>
          </div>
        </div>
      </div>
    </Cursor>
  </Teleport>
</template>
