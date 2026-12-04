<script setup lang="ts">
import {
  NOTIFICATION_ICONS,
  type NotificationItem,
  type NotificationType,
} from '@animal-island/core';
import { computed, type VNodeChild } from 'vue';

defineOptions({ name: 'NotificationCard' });

const props = defineProps<{
  item: NotificationItem<VNodeChild>;
  closeAria: string;
}>();

const emit = defineEmits<{ (e: 'dismiss', key: string): void }>();

const shapeList = computed(() => NOTIFICATION_ICONS[props.item.type as NotificationType]);
const clickable = computed(() => Boolean(props.item.onClick));

const rootClass = computed(() => [
  'animal-notification',
  `animal-notification--${props.item.type}`,
  `animal-notification--${props.item.placement}`,
  props.item.className,
]);

const role = computed(() =>
  clickable.value ? 'button' : props.item.type === 'error' ? 'alert' : 'status',
);

function handleClick() {
  props.item.onClick?.();
}

function handleKeyDown(event: KeyboardEvent) {
  if (!clickable.value) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  props.item.onClick?.();
}

function handleClose(event: Event) {
  event.stopPropagation();
  emit('dismiss', props.item.key);
}

/** node 类字段统一走这个函数式组件渲染：模板插值只会把 VNode 字符串化。 */
function NodeView(node: VNodeChild) {
  return () => node;
}
</script>

<template>
  <div
    data-part="root"
    :class="rootClass"
    :style="item.style as Record<string, string> | undefined"
    :data-leaving="item.leaving ? '' : undefined"
    :data-clickable="clickable ? '' : undefined"
    :role="role"
    :aria-live="item.type === 'error' ? 'assertive' : 'polite'"
    aria-atomic="true"
    :tabindex="clickable ? 0 : undefined"
    @click="handleClick"
    @keydown="handleKeyDown"
  >
    <div data-part="icon" class="animal-notification__icon" aria-hidden="true">
      <component :is="NodeView(item.icon)" v-if="item.icon != null" />
      <svg v-else viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
        <template v-for="(shape, index) in shapeList" :key="index">
          <circle
            v-if="shape.kind === 'circle'"
            :cx="shape.cx"
            :cy="shape.cy"
            :r="shape.r"
            :fill="shape.fill"
          />
          <path
            v-else
            :d="shape.d"
            :fill="shape.fill"
            :stroke="shape.stroke"
            :stroke-width="shape.strokeWidth"
            :stroke-linecap="shape.strokeLinecap"
            :stroke-linejoin="shape.strokeLinejoin"
          />
        </template>
      </svg>
    </div>

    <div data-part="body" class="animal-notification__body">
      <div data-part="title" class="animal-notification__title">
        <component :is="NodeView(item.message)" />
      </div>
      <div
        v-if="item.description !== undefined && item.description !== null"
        data-part="description"
        class="animal-notification__description"
      >
        <component :is="NodeView(item.description)" />
      </div>
    </div>

    <div
      v-if="item.btn !== undefined && item.btn !== null"
      data-part="actions"
      class="animal-notification__actions"
    >
      <component :is="NodeView(item.btn)" />
    </div>

    <button
      type="button"
      data-part="close"
      class="animal-notification__close"
      :aria-label="closeAria"
      @click="handleClose"
    >
      <component :is="NodeView(item.closeIcon)" v-if="item.closeIcon != null" />
      <span v-else aria-hidden="true">×</span>
    </button>
  </div>
</template>
