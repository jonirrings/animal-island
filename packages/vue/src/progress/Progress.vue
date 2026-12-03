<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import type { ProgressProps } from './types.js';

defineOptions({ name: 'Progress' });

const props = withDefaults(defineProps<ProgressProps>(), {
  size: 'middle',
  variant: undefined,
  tone: 'mint',
  color: undefined,
  wave: false,
  animated: true,
  showInfo: true,
  infoFormat: undefined,
  infoPosition: 'right',
  duration: 0.6,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
});

const INSIDE_MIN_FILL = 18;

const safePercent = computed(() => {
  const value = props.percent;
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, value));
});

const renderedInfo = computed(() =>
  props.infoFormat ? props.infoFormat(safePercent.value) : `${Math.round(safePercent.value)}%`,
);

const trackRef = ref<HTMLElement | null>(null);
const trackWidth = ref(0);

function measure() {
  const element = trackRef.value;
  if (!element) return;
  trackWidth.value = element.clientWidth;
}

let observer: ResizeObserver | undefined;

onMounted(() => {
  measure();
  if (typeof ResizeObserver === 'undefined' || !trackRef.value) return;
  observer = new ResizeObserver(measure);
  observer.observe(trackRef.value);
});

onBeforeUnmount(() => observer?.disconnect());

watch(
  () => props.size,
  () => measure(),
  { flush: 'post' },
);

const fillStyle = computed(() => {
  const base: Record<string, string> = {
    width: `${safePercent.value}%`,
    transitionDuration: `${props.duration}s`,
  };
  if (props.variant) {
    base['backgroundRepeat'] = 'no-repeat';
    base['backgroundPosition'] = 'left top';
    base['backgroundSize'] = trackWidth.value > 0 ? `${trackWidth.value}px auto` : '100% auto';
  } else if (props.color) {
    base['backgroundColor'] = props.color;
    base['backgroundImage'] =
      'linear-gradient(180deg, rgb(255 255 255 / 24%), transparent 60%, rgb(61 52 40 / 8%))';
  }
  return base;
});

const insideVisible = computed(
  () => props.showInfo && props.infoPosition === 'inside' && safePercent.value >= INSIDE_MIN_FILL,
);
const insideFallback = computed(
  () => props.showInfo && props.infoPosition === 'inside' && safePercent.value < INSIDE_MIN_FILL,
);
const wavePlaying = computed(
  () => props.wave && props.animated && safePercent.value > 0 && safePercent.value < 100,
);
const waveStyle = computed(() => ({
  '--animal-wave-play-state': wavePlaying.value ? 'running' : 'paused',
}));
</script>

<template>
  <div
    class="animal-progress"
    data-part="root"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="Math.round(safePercent)"
    :aria-valuetext="renderedInfo"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
  >
    <div class="animal-progress__row" :class="`animal-progress__row--${infoPosition}`" data-part="row">
      <div
        v-if="showInfo && infoPosition === 'top'"
        class="animal-progress__info animal-progress__info--top"
        data-part="info"
      >
        {{ renderedInfo }}
      </div>

      <div
        ref="trackRef"
        class="animal-progress__track"
        :class="`animal-progress__track--${size}`"
        data-part="track"
      >
        <div
          class="animal-progress__fill"
          data-part="fill"
          :data-scene="variant"
          :data-tone="tone"
          :data-no-transition="duration === 0 ? '' : undefined"
          :style="fillStyle"
        >
          <span
            v-if="wave"
            class="animal-progress__wave"
            data-part="wave"
            aria-hidden="true"
            :style="waveStyle"
          />
          <span
            v-if="insideVisible"
            class="animal-progress__info-inside"
            data-part="infoInside"
          >
            {{ renderedInfo }}
          </span>
        </div>
        <span
          v-if="insideFallback"
          class="animal-progress__info-inside animal-progress__info-inside--fallback"
          data-part="infoInside"
        >
          {{ renderedInfo }}
        </span>
      </div>

      <div
        v-if="showInfo && infoPosition === 'right'"
        class="animal-progress__info animal-progress__info--right"
        data-part="info"
      >
        {{ renderedInfo }}
      </div>
    </div>
  </div>
</template>
