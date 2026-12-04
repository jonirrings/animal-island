<script setup lang="ts">
import { focusInto, pushBackground, trapTabKey } from '@animal-island/core';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue';
import type { ClassValue, StyleValue } from 'vue';

import Cursor from '../cursor/Cursor.vue';
import { useEnvironment, useScopedMessages } from '../internal/environment.js';
import { useInstanceId } from '../internal/id.js';
import { nodeRenderer } from '../internal/render.js';
import { bodyScrollLock } from '../internal/scroller.js';
import type { DrawerEmits, DrawerProps } from './types.js';

defineOptions({ name: 'Drawer', inheritAttrs: false });

const props = withDefaults(defineProps<DrawerProps>(), {
  title: undefined,
  placement: 'right',
  width: 378,
  height: 300,
  maskClosable: true,
  pushBackground: true,
  footer: undefined,
  maskStyle: undefined,
  messages: undefined,
});

const emit = defineEmits<DrawerEmits>();
const attrs = useAttrs();

const environment = useEnvironment();
const text = useScopedMessages('drawer', () => props.messages);

const instanceId = useInstanceId('animal-drawer');
const titleId = `${instanceId}-title`;

/** 服务端不渲染 portal：首帧返回空，挂载后才出现（始终存在的关闭态面板）。 */
const isMounted = ref(false);
onMounted(() => {
  isMounted.value = true;
});

const dialogRef = ref<HTMLElement | null>(null);
let previouslyFocused: HTMLElement | null = null;
let focusTimer: number | null = null;
let releasePush: (() => void) | null = null;
let keyHandler: ((event: KeyboardEvent) => void) | null = null;
let holdingLock = false;

const teleportTarget = computed<HTMLElement | string>(() => {
  const container = environment.value.container;
  if (container) return container;
  return typeof document === 'undefined' ? 'body' : document.body;
});

const state = computed(() => (props.open ? 'open' : 'closed'));

const panelClass = computed<ClassValue>(() => [
  'animal-drawer',
  `animal-drawer--${props.placement}`,
  props.className,
  attrs['class'] as ClassValue,
]);

const panelStyle = computed<StyleValue>(() => [
  props.placement === 'left' || props.placement === 'right'
    ? { width: typeof props.width === 'number' ? `${props.width}px` : props.width }
    : { height: typeof props.height === 'number' ? `${props.height}px` : props.height },
  attrs['style'] as StyleValue,
]);

const TitleNode = nodeRenderer(() => props.title);
const FooterNode = nodeRenderer(() => props.footer);
const footerVisible = computed(() => props.footer !== null && props.footer !== undefined);

function requestClose() {
  emit('update:open', false);
  emit('close');
}

function handleMaskClick() {
  if (props.maskClosable) requestClose();
}

function acquire() {
  if (typeof document === 'undefined') return;
  previouslyFocused = (document.activeElement as HTMLElement | null) ?? null;
  bodyScrollLock.lock();
  holdingLock = true;

  focusTimer = window.setTimeout(() => focusInto(dialogRef.value), 0);

  keyHandler = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      requestClose();
      return;
    }
    trapTabKey(event, { getRoot: () => dialogRef.value });
  };
  document.addEventListener('keydown', keyHandler);

  if (props.pushBackground) {
    releasePush = pushBackground({
      isIgnored: (element) => element.hasAttribute('data-animal-drawer-portal'),
    });
  }
}

function release() {
  if (focusTimer !== null) {
    window.clearTimeout(focusTimer);
    focusTimer = null;
  }
  if (keyHandler) {
    document.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
  releasePush?.();
  releasePush = null;
  if (holdingLock) {
    bodyScrollLock.unlock();
    holdingLock = false;
  }
  previouslyFocused?.focus?.();
  previouslyFocused = null;
}

watch(
  [() => props.open, isMounted],
  ([open, mounted]) => {
    // 服务端与挂载前只记录状态，不碰 document；挂载后若已打开再补一次。
    if (open && mounted) acquire();
    else release();
  },
  { immediate: true, flush: 'post' },
);

onBeforeUnmount(release);
</script>

<template>
  <Teleport v-if="isMounted" :to="teleportTarget">
    <div data-animal-drawer-portal>
      <Cursor>
        <div
          data-part="mask"
          class="animal-drawer__mask"
          :data-state="state"
          :style="maskStyle"
          :aria-hidden="!open"
          :inert="open ? undefined : true"
          @click="handleMaskClick"
        >
          <div
            ref="dialogRef"
            data-part="root"
            :class="panelClass"
            :data-state="state"
            :style="panelStyle"
            role="dialog"
            aria-modal="true"
            :aria-labelledby="title != null ? titleId : undefined"
            :aria-hidden="!open"
            :inert="open ? undefined : true"
            tabindex="-1"
            @click.stop
          >
            <div v-if="title != null" data-part="header" class="animal-drawer__header">
              <div data-part="title" class="animal-drawer__title" :id="titleId">
                <component :is="TitleNode" />
              </div>
              <button
                type="button"
                data-part="close"
                class="animal-drawer__close"
                :aria-label="text.closeAria"
                @click="requestClose()"
              >
                ×
              </button>
            </div>
            <div data-part="body" class="animal-drawer__body">
              <slot />
            </div>
            <div v-if="footerVisible" data-part="footer" class="animal-drawer__footer">
              <slot name="footer">
                <component :is="FooterNode" />
              </slot>
            </div>
          </div>
        </div>
      </Cursor>
    </div>
  </Teleport>
</template>
