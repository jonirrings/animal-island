<script setup lang="ts">
import { decimalCount, formatCount, resolveCountUpEasing } from '@animal-island/core';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue';
import type { ClassValue, VNodeChild } from 'vue';

import { nodeRenderer } from '../internal/render.js';
import type { CountUpProps, CountUpRenderState } from './types.js';

defineOptions({ name: 'CountUp', inheritAttrs: false });

const props = withDefaults(defineProps<CountUpProps>(), {
  start: 0,
  duration: 2,
  isCounting: false,
  decimalPlaces: undefined,
  decimalSeparator: '.',
  thousandsSeparator: '',
  easing: 'easeOutCubic',
  formatter: undefined,
  updateInterval: 0,
  prefix: undefined,
  suffix: undefined,
  size: 'middle',
  variant: 'default',
  bordered: false,
  celebrate: false,
  onUpdate: undefined,
  onComplete: undefined,
});

defineSlots<{
  default?: (state: CountUpRenderState) => unknown;
  prefix?: () => unknown;
  suffix?: () => unknown;
  badge?: () => unknown;
}>();

const attrs = useAttrs();

/** 庆祝动效的总时长（ms），略大于 CSS 动画时长，用于自动摘掉状态以便下次重播。 */
const CELEBRATE_DURATION = 900;

const places = computed(() =>
  props.decimalPlaces ?? Math.max(decimalCount(props.start), decimalCount(props.end)),
);

const display = ref(props.start);
const counting = ref(false);
const celebrating = ref(false);
/** 递增即重启动画：reset 与 onComplete 的重播都靠它触发主 effect */
const runToken = ref(0);

let frame: number | null = null;
let repeatTimer: ReturnType<typeof setTimeout> | null = null;
let celebrateTimer: ReturnType<typeof setTimeout> | null = null;
let elapsed = 0;
let lastTimestamp: number | null = null;
let completed = false;
let pendingStart: number | undefined;
/** 上一次真正渲染出来的文案，用于跳过文案没变的帧 */
let formattedKey: string | null = null;
/** 已生效的 起始值|目标值|时长 组合，变化即重新开始 */
let targetKey = `${props.start}|${props.end}|${props.duration}`;
let tokenSnapshot = 0;
let isMounted = false;
let disposeRun: (() => void) | null = null;

const formatValue = (value: number): VNodeChild =>
  props.formatter
    ? props.formatter(value)
    : formatCount(value, {
        decimalPlaces: places.value,
        decimalSeparator: props.decimalSeparator,
        thousandsSeparator: props.thousandsSeparator,
      });

const formattedKeyOf = (value: number): string | null => {
  const rendered = formatValue(value);
  return typeof rendered === 'string' || typeof rendered === 'number'
    ? String(rendered)
    : null;
};

/** 只在渲染文案真的变化时改 display */
const commit = (next: number, force = false) => {
  const key = formattedKeyOf(next);
  if (!force && key !== null && key === formattedKey) return;
  formattedKey = key;
  display.value = next;
};

/** 重置到起始值并重新播放 */
function reset(newStartAt?: number) {
  pendingStart = newStartAt;
  runToken.value += 1;
}

function run(registerCleanup: (cleanup: () => void) => void) {
  const clearFrame = () => {
    if (frame !== null) {
      globalThis.cancelAnimationFrame(frame);
      frame = null;
    }
  };
  const clearRepeat = () => {
    if (repeatTimer !== null) {
      clearTimeout(repeatTimer);
      repeatTimer = null;
    }
  };
  registerCleanup(() => {
    clearFrame();
    clearRepeat();
  });

  const startAt = props.start;
  const endAt = props.end;
  const duration = props.duration;

  // 起始值 / 目标值 / 时长变化时重播；reset 与重播通过 runToken 触发
  const target = `${startAt}|${endAt}|${duration}`;
  const restart = target !== targetKey || runToken.value !== tokenSnapshot;
  const pending = pendingStart;
  targetKey = target;
  tokenSnapshot = runToken.value;

  if (restart) {
    elapsed = 0;
    lastTimestamp = null;
    completed = false;
    celebrating.value = false;
    commit(typeof pending === 'number' ? pending : startAt, true);
  }
  pendingStart = undefined;

  if (!props.isCounting || completed) {
    counting.value = false;
    return;
  }

  // 环境不支持 rAF（老浏览器 / 非可视化环境）时退化为静态展示，不抛错
  if (
    typeof globalThis.requestAnimationFrame !== 'function' ||
    typeof globalThis.cancelAnimationFrame !== 'function'
  ) {
    counting.value = false;
    return;
  }

  const finish = (elapsedMs: number) => {
    completed = true;
    lastTimestamp = null;
    counting.value = false;
    commit(endAt, true);

    if (props.celebrate) {
      celebrating.value = true;
      if (celebrateTimer !== null) clearTimeout(celebrateTimer);
      celebrateTimer = setTimeout(() => {
        celebrateTimer = null;
        celebrating.value = false;
      }, CELEBRATE_DURATION);
    }

    const result = props.onComplete?.(elapsedMs / 1_000);
    if (result && result.shouldRepeat) {
      clearRepeat();
      repeatTimer = setTimeout(
        () => {
          repeatTimer = null;
          pendingStart = result.newStartAt;
          runToken.value += 1;
        },
        Math.max(0, result.delay ?? 0) * 1_000,
      );
    }
  };

  const totalMs = Math.max(0, duration) * 1_000;

  // duration=0 直接到位；onComplete 仍可能排下重播计时器，所以同样要交出 cleanup
  if (totalMs === 0) {
    finish(0);
    return;
  }

  const step = (timestamp: number): void => {
    frame = null;
    // 首帧只记录时间基准，保证 elapsed 从 0 开始
    if (lastTimestamp === null) {
      lastTimestamp = timestamp;
      frame = globalThis.requestAnimationFrame(step);
      return;
    }

    elapsed += timestamp - lastTimestamp;
    lastTimestamp = timestamp;

    const intervalMs = Math.max(0, props.updateInterval) * 1_000;
    // updateInterval > 0 时把时间轴量化，取值只在间隔边界变化
    const quantized = intervalMs > 0 ? Math.floor(elapsed / intervalMs) * intervalMs : elapsed;
    const done = elapsed >= totalMs;
    const progress = done ? 1 : Math.min(1, Math.max(0, quantized / totalMs));
    const next = done
      ? endAt
      : startAt + (endAt - startAt) * resolveCountUpEasing(props.easing)(progress);

    props.onUpdate?.(next);

    if (done) {
      finish(elapsed);
      return;
    }

    commit(next);
    frame = globalThis.requestAnimationFrame(step);
  };

  lastTimestamp = null;
  counting.value = true;
  frame = globalThis.requestAnimationFrame(step);
}

function restartRun() {
  disposeRun?.();
  disposeRun = null;
  run((cleanup) => {
    disposeRun = cleanup;
  });
}

const stopWatching = watch(
  [() => props.isCounting, () => props.start, () => props.end, () => props.duration, runToken],
  () => {
    if (isMounted) restartRun();
  },
);

onMounted(() => {
  isMounted = true;
  restartRun();
});

onBeforeUnmount(() => {
  isMounted = false;
  stopWatching();
  disposeRun?.();
  disposeRun = null;
  if (celebrateTimer !== null) {
    clearTimeout(celebrateTimer);
    celebrateTimer = null;
  }
});

const readable = computed(() =>
  counting.value
    ? ''
    : formatCount(display.value, {
        decimalPlaces: places.value,
        decimalSeparator: props.decimalSeparator,
        thousandsSeparator: props.thousandsSeparator,
      }),
);

const celebrateText = computed(() =>
  props.celebrate && typeof props.celebrate === 'object' ? props.celebrate.text : undefined,
);

const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const rootClass = computed<ClassValue>(() => [
  'animal-count-up',
  `animal-count-up--${props.size}`,
  `animal-count-up--${props.variant}`,
  attrs['class'] as ClassValue,
]);

const DisplayNode = nodeRenderer(() => formatValue(display.value));
const PrefixNode = nodeRenderer(() => props.prefix);
const SuffixNode = nodeRenderer(() => props.suffix);
const BadgeNode = nodeRenderer(() => celebrateText.value);

defineExpose({ reset });
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="rootClass"
    :style="attrs.style"
    data-part="root"
    :data-bordered="bordered ? '' : undefined"
    :data-counting="counting ? '' : undefined"
    :data-celebrating="celebrating ? '' : undefined"
    role="status"
  >
    <span data-part="plateWrap" class="animal-count-up__plate-wrap">
      <span v-if="celebrating" data-part="effects" class="animal-count-up__effects" aria-hidden="true">
        <span data-part="ring" class="animal-count-up__ring" />
        <span data-part="ring" class="animal-count-up__ring" />
        <span data-part="sparkles" class="animal-count-up__sparkles">
          <span
            v-for="index in 4"
            :key="index"
            data-part="sparkle"
            class="animal-count-up__sparkle"
          />
        </span>
        <span
          v-if="celebrateText !== undefined || $slots['badge']"
          data-part="badgeWrap"
          class="animal-count-up__badge-wrap"
        >
          <span data-part="badge" class="animal-count-up__badge">
            <slot name="badge">
              <component :is="BadgeNode" />
            </slot>
          </span>
        </span>
      </span>

      <span data-part="plate" class="animal-count-up__plate" aria-hidden="true">
        <span
          v-if="prefix !== undefined || $slots['prefix']"
          data-part="affix"
          class="animal-count-up__affix"
        >
          <slot name="prefix">
            <component :is="PrefixNode" />
          </slot>
        </span>

        <span data-part="number" class="animal-count-up__number">
          <slot :value="display" :reset="reset">
            <component :is="DisplayNode" />
          </slot>
        </span>

        <span
          v-if="suffix !== undefined || $slots['suffix']"
          data-part="affix"
          class="animal-count-up__affix"
        >
          <slot name="suffix">
            <component :is="SuffixNode" />
          </slot>
        </span>
      </span>
    </span>

    <span data-part="srOnly" class="animal-count-up__sr-only">{{ readable }}</span>
  </div>
</template>
