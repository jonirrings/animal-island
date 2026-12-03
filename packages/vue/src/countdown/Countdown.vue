<script setup lang="ts">
import {
  countdownPlaceholder,
  parseCountdownFormat,
  resolveCountdownReminderColor,
  resolveCountdownShake,
  splitCountdownSeconds,
  DEFAULT_COUNTDOWN_REMINDERS,
  type CountdownToken,
} from '@animal-island/core';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue';
import type { ClassValue, StyleValue } from 'vue';

import { nodeRenderer } from '../internal/render.js';
import DigitRoll from './DigitRoll.vue';
import type { CountdownProps, CountdownReminderRule } from './types.js';

defineOptions({ name: 'Countdown', inheritAttrs: false });

const props = withDefaults(defineProps<CountdownProps>(), {
  format: 'HH:mm:ss',
  prefix: undefined,
  size: 'middle',
  variant: 'default',
  bordered: false,
  reminder: false,
  shake: false,
  onChange: undefined,
  onFinish: undefined,
});

defineSlots<{ prefix?: () => unknown }>();

const attrs = useAttrs();

const toTimestamp = (value: number | Date) => (value instanceof Date ? value.getTime() : value);

const deadline = computed(() => toTimestamp(props.value));

const remaining = ref(0);
const mounted = ref(false);
const rootRef = ref<HTMLDivElement | null>(null);

let finished = false;
let timer: ReturnType<typeof setInterval> | undefined;

const stop = () => {
  if (timer !== undefined) {
    clearInterval(timer);
    timer = undefined;
  }
};

const update = () => {
  const next = Math.max(0, deadline.value - Date.now());
  remaining.value = next;
  props.onChange?.(next);

  if (next === 0) {
    if (!finished) {
      finished = true;
      props.onFinish?.();
    }
    // 归零后停表，避免空转
    stop();
  }
  return next;
};

const start = () => {
  stop();
  finished = false;
  mounted.value = true;
  if (update() > 0) timer = setInterval(update, 250);
};

onMounted(start);

watch(deadline, () => {
  if (mounted.value) start();
});

onBeforeUnmount(stop);

const shakeOptions = computed(() => resolveCountdownShake(props.shake));

// 与显示一致地用向上取整的秒数判断提醒，避免还显示 11 秒时提前进入 10 秒提醒
const remainingSeconds = computed(() =>
  mounted.value ? Math.ceil(remaining.value / 1_000) : null,
);

const reminderRules = computed<readonly CountdownReminderRule[]>(() => {
  if (props.reminder === true) return DEFAULT_COUNTDOWN_REMINDERS;
  return Array.isArray(props.reminder) ? props.reminder : [];
});

const reminderColor = computed(() => {
  const seconds = remainingSeconds.value;
  if (seconds === null) return undefined;
  return resolveCountdownReminderColor(seconds, reminderRules.value);
});

const shaking = computed(
  () =>
    remainingSeconds.value !== null &&
    remainingSeconds.value > 0 &&
    remainingSeconds.value <= shakeOptions.value.seconds,
);
const urgent = computed(
  () =>
    remainingSeconds.value !== null &&
    shaking.value &&
    remainingSeconds.value <= shakeOptions.value.urgentSeconds,
);

// 抖动是无限循环动画：离屏或页面在后台时暂停，避免白烧 CPU。
// 不支持的旧环境退化为「一直播放」，不报错。
const motionVisible = ref(false);
let observer: IntersectionObserver | null = null;
let inView = false;
let listening = false;

const syncMotion = () => {
  motionVisible.value = inView && !document.hidden;
};

function teardownMotion() {
  observer?.disconnect();
  observer = null;
  if (listening) {
    document.removeEventListener('visibilitychange', syncMotion);
    listening = false;
  }
}

function setupMotion() {
  teardownMotion();
  const element = rootRef.value;
  if (!element || !shaking.value) return;

  inView = typeof IntersectionObserver === 'undefined';
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? false;
      syncMotion();
    });
    observer.observe(element);
  }

  document.addEventListener('visibilitychange', syncMotion);
  listening = true;
  syncMotion();
}

watch(shaking, (value) => {
  if (value) setupMotion();
  else teardownMotion();
});

onMounted(() => {
  if (shaking.value) setupMotion();
});

onBeforeUnmount(teardownMotion);

const parts = computed(() => parseCountdownFormat(props.format));
const digits = computed(() =>
  splitCountdownSeconds(remainingSeconds.value ?? 0, props.format),
);
const placeholder = computed(() => countdownPlaceholder(props.format));

// 读屏文本：滚动数字条对辅助技术隐藏，用完整格式化串代替
const readable = computed(() =>
  mounted.value
    ? parts.value
        .map((part) => (part.kind === 'token' ? digits.value[part.token] : part.text))
        .join('')
    : placeholder.value,
);

const isColon = (text: string) => /[:：]/.test(text);

const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const rootClass = computed<ClassValue>(() => [
  'animal-countdown',
  `animal-countdown--${props.size}`,
  `animal-countdown--${props.variant}`,
  attrs['class'] as ClassValue,
]);

const rootStyle = computed<StyleValue>(() => {
  const style: Record<string, string> = {
    '--countdown-shake-duration': `${shakeOptions.value.duration}ms`,
    '--countdown-shake-distance': `${shakeOptions.value.distance}px`,
    '--countdown-shake-angle': `${shakeOptions.value.rotation}deg`,
    '--countdown-urgent-duration': `${shakeOptions.value.urgentDuration}ms`,
    '--countdown-urgent-distance': `${shakeOptions.value.urgentDistance}px`,
    '--countdown-urgent-angle': `${shakeOptions.value.urgentRotation}deg`,
    '--countdown-shake-easing': shakeOptions.value.easing,
  };
  if (reminderColor.value !== undefined) {
    style['--animal-countdown-reminder-color'] = reminderColor.value;
  }
  return [style, attrs['style'] as StyleValue];
});

const groupStyle = computed<StyleValue>(() =>
  shaking.value
    ? { animationPlayState: motionVisible.value ? 'running' : 'paused' }
    : undefined,
);

const PrefixNode = nodeRenderer(() => props.prefix);

const tokenDigits = (token: CountdownToken) => digits.value[token].split('');
</script>

<template>
  <div
    ref="rootRef"
    v-bind="rootAttrs"
    :class="rootClass"
    :style="rootStyle"
    data-part="root"
    :data-bordered="bordered ? '' : undefined"
    :data-reminding="reminderColor ? '' : undefined"
    :data-shaking="shaking ? '' : undefined"
    :data-urgent="urgent ? '' : undefined"
    role="timer"
    aria-live="off"
  >
    <span
      v-if="prefix !== undefined || $slots['prefix']"
      data-part="prefix"
      class="animal-countdown__prefix"
    >
      <slot name="prefix">
        <component :is="PrefixNode" />
      </slot>
    </span>

    <span
      data-part="group"
      class="animal-countdown__group"
      aria-hidden="true"
      :style="groupStyle"
    >
      <template v-if="mounted">
        <template v-for="(part, index) in parts" :key="index">
          <span
            v-if="part.kind === 'token'"
            data-part="unit"
            class="animal-countdown__unit"
          >
            <DigitRoll
              v-for="(digit, digitIndex) in tokenDigits(part.token)"
              :key="`${part.token}-${digitIndex}`"
              :digit="digit"
            />
          </span>
          <span
            v-else
            :data-part="isColon(part.text) ? 'colon' : 'sep'"
            :class="isColon(part.text) ? 'animal-countdown__colon' : 'animal-countdown__sep'"
          >
            {{ part.text }}
          </span>
        </template>
      </template>
      <template v-else>{{ placeholder }}</template>
    </span>

    <span data-part="srOnly" class="animal-countdown__sr-only">{{ readable }}</span>
  </div>
</template>
