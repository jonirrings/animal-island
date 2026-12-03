<script setup lang="ts">
import { iconCycles } from '@animal-island/core';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import type { DividerProps } from './types.js';

defineOptions({ name: 'Divider' });

const props = withDefaults(defineProps<DividerProps>(), {
  type: 'dashed-brown',
  animated: true,
  icon: undefined,
  iconSize: 24,
  iconGap: 8,
});

const root = ref<HTMLElement | null>(null);
const cycles = ref(1);

const iconMode = computed(() => props.icon !== undefined && props.icon !== null);

function updateCycles() {
  const element = root.value;
  if (!element) return;
  cycles.value = iconCycles(element.clientWidth, props.iconSize, props.iconGap);
}

let observer: ResizeObserver | undefined;

function ensureObserver() {
  if (typeof ResizeObserver === 'undefined' || !root.value || observer) return;
  observer = new ResizeObserver(updateCycles);
  observer.observe(root.value);
}

onMounted(() => {
  if (!iconMode.value) return;
  updateCycles();
  ensureObserver();
});

watch(
  [iconMode, () => props.iconSize, () => props.iconGap],
  () => {
    if (!iconMode.value) {
      observer?.disconnect();
      observer = undefined;
      return;
    }
    updateCycles();
    ensureObserver();
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  observer?.disconnect();
  stopWave();
});

// 波浪只在视口内且页面可见时播放，避免后台或离屏装饰持续重绘。
const playing = ref(false);
let waveObserver: IntersectionObserver | undefined;

function stopWave() {
  waveObserver?.disconnect();
  waveObserver = undefined;
  document.removeEventListener('visibilitychange', updateWave);
  playing.value = false;
}

function updateWave() {
  playing.value = visible && !document.hidden;
}

let visible = false;

function startWave() {
  stopWave();
  const element = root.value;
  if (!element) return;

  visible = typeof IntersectionObserver === 'undefined';
  if (typeof IntersectionObserver !== 'undefined') {
    waveObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      updateWave();
    });
    waveObserver.observe(element);
  }
  document.addEventListener('visibilitychange', updateWave);
  updateWave();
}

const waveStyle = computed(() => ({
  '--animal-wave-play-state': playing.value ? 'running' : 'paused',
}));

watch(
  [() => props.type, () => props.animated, iconMode],
  () => {
    if (!iconMode.value && props.type === 'ocean-wave' && props.animated) startWave();
    else stopWave();
  },
  { flush: 'post' },
);

onMounted(() => {
  if (!iconMode.value && props.type === 'ocean-wave' && props.animated) startWave();
});

const rootClass = computed(() => [
  'animal-divider',
  iconMode.value ? 'animal-divider--icon' : `animal-divider--${props.type}`,
]);
</script>

<template>
  <div
    ref="root"
    :class="rootClass"
    data-part="root"
    :data-icon="iconMode ? '' : undefined"
  >
    <template v-if="iconMode">
      <div v-for="index in cycles" :key="index" class="animal-divider__icon-cycle" data-part="iconCycle">
        <component :is="icon" />
        <span
          v-if="index < cycles"
          class="animal-divider__icon-gap"
          data-part="iconGap"
          :style="{ width: `${iconGap}px` }"
        >
          <span class="animal-divider__icon-line" data-part="iconLine" />
        </span>
      </div>
    </template>
    <span
      v-else-if="type === 'ocean-wave'"
      class="animal-divider__wave"
      data-part="wave"
      aria-hidden="true"
      :style="waveStyle"
    />
  </div>
</template>
