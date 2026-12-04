<script setup lang="ts">
import { resolveTimeParts } from '@animal-island/core';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from 'vue';

import type { TimeProps } from './types.js';

defineOptions({ name: 'Time', inheritAttrs: false });

const props = withDefaults(defineProps<TimeProps>(), {
  variant: 'default',
  weekdayFormat: 'dddd',
  dateFormat: undefined,
  locale: 'en',
});

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

/** SSR 首帧为 null，渲染等宽占位串；挂载后才读真实时间。 */
const now = ref<Date | null>(null);
let timer: ReturnType<typeof setInterval> | null = null;

const parts = computed(() =>
  resolveTimeParts(now.value, {
    locale: props.locale,
    weekdayFormat: props.weekdayFormat,
    dateFormat: props.dateFormat,
  }),
);

onMounted(() => {
  now.value = new Date();
  timer = setInterval(() => {
    now.value = new Date();
  }, 1_000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
  timer = null;
});
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="['animal-time', `animal-time--${props.variant}`, attrs.class]"
    :style="attrs.style"
    data-part="root"
    role="timer"
    aria-live="off"
  >
    <div data-part="clock" class="animal-time__clock">
      {{ parts.hour
      }}<span data-part="colon" class="animal-time__colon">:</span>{{ parts.minute }}
    </div>

    <template v-if="props.variant === 'game'">
      <div data-part="divider" class="animal-time__divider" aria-hidden="true" />
      <div data-part="gameDate" class="animal-time__game-date">
        <span data-part="gameMonthDay" class="animal-time__game-month-day">
          {{ parts.monthDay }}
        </span>
        <span data-part="gameWeekday" class="animal-time__game-weekday">{{ parts.weekday }}</span>
      </div>
    </template>

    <div v-else data-part="date" class="animal-time__date">
      <span data-part="weekday" class="animal-time__weekday">{{ parts.weekday }}</span>
      <span data-part="dot" class="animal-time__dot" aria-hidden="true">·</span>
      <span data-part="monthDay" class="animal-time__month-day">{{ parts.monthDay }}</span>
    </div>
  </div>
</template>
