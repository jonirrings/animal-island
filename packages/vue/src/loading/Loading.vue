<script setup lang="ts">
import { createSnowflakes } from '@animal-island/core';
import { computed, onBeforeUnmount, ref, useAttrs, watch } from 'vue';
import type { ClassValue, StyleValue } from 'vue';

import { nodeRenderer } from '../internal/render.js';
import type { LoadingProps } from './types.js';

defineOptions({ name: 'Loading', inheritAttrs: false });

const props = withDefaults(defineProps<LoadingProps>(), {
  type: 'snow',
  active: true,
  showBoat: true,
  tip: undefined,
  delay: 0,
  fadeDuration: 0.6,
  zIndex: 3000,
});

defineSlots<{ tip?: () => unknown }>();

const attrs = useAttrs();

const FLAKE_COUNT = 50;

/**
 * 雪花参数在模块作用域算一次。
 *
 * `createSnowflakes` 用固定种子，所以结果确定：服务端与客户端一致，
 * 多个 Loading 实例共享同一组参数也不会出现「同屏两种雪」。
 */
const FLAKES = createSnowflakes(FLAKE_COUNT);

/** 帆船：船身整体缩小，缩放支点取船底中心，船底留在原处、水面不动。 */
const BOAT_PIVOT_X = 24;
const BOAT_PIVOT_Y = 39.32;
const BOAT_SCALE = 0.8;

const WAVE_PATH =
  'M4.85 43.15 C 8.68 41.24 10.59 45.07 14.42 43.15 C 18.25 41.24 20.17 45.07 24 43.15 ' +
  'C 27.83 41.24 29.75 45.07 33.58 43.15 C 37.41 41.24 39.32 45.07 43.15 43.15';

/**
 * 波浪路径横跨 4.85 → 43.15，4 段等长（每段 9.575），整周期 38.3。
 * 把整条平移 -4.85 让第 0 份从画布原点开始，再按整周期铺开。
 */
const WAVE_TILE = 38.3;
const WAVE_OFFSETS = [-2, -1, 0, 1].map((index) => -4.85 + index * WAVE_TILE);

/** 露出的波浪只取中间 3 个周期（28.74 单位），用嵌套 `<svg>` 硬切，不做渐变淡出。 */
const WAVE_WINDOW_X = 9.63;
const WAVE_WINDOW_W = 28.74;

/** 波浪整体下沉一点，让船身与水面之间留出空隙。 */
const WAVE_DROP = 1.2;

const BOAT_TRANSFORM = `translate(${BOAT_PIVOT_X} ${BOAT_PIVOT_Y}) scale(${BOAT_SCALE}) translate(${-BOAT_PIVOT_X} ${-BOAT_PIVOT_Y})`;
const WAVE_VIEW_BOX = `${WAVE_WINDOW_X} 0 ${WAVE_WINDOW_W} 48`;
const WAVE_STYLE = { '--animal-sailboat-wave-scroll': `${WAVE_WINDOW_W}px` };

const isCircle = computed(() => props.type === 'circle');

/** SSR 期间不排显示计时器：服务端没有「稍后」可言，水合由客户端的 watch 接管。 */
const isServer = typeof window === 'undefined';

// 初值直接由 props 推导：若从 false 起步，要等 watch 跑完才置 true，
// 首帧会漏出遮罩底下的内容 —— 挂载瞬间就 active 的场景（页面级 Loading）
// 会看到内容闪一下再被盖住。
const shown = ref(props.active && props.delay === 0);
const exiting = ref(false);
const maskRadius = ref(0);
const rootRef = ref<HTMLDivElement | null>(null);

let showTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

const TipNode = nodeRenderer(() => props.tip);

watch(
  [() => props.active, () => props.delay, () => props.fadeDuration],
  () => {
    if (showTimer !== undefined) {
      clearTimeout(showTimer);
      showTimer = undefined;
    }

    if (props.active) {
      // 淡出途中恢复开启：取消卸载计时，立即回到不透明
      if (hideTimer !== undefined) {
        clearTimeout(hideTimer);
        hideTimer = undefined;
      }
      exiting.value = false;
      if (props.delay === 0) {
        shown.value = true;
      } else if (!isServer) {
        showTimer = setTimeout(() => {
          shown.value = true;
          showTimer = undefined;
        }, props.delay);
      }
      return;
    }

    // active=false：只有显示过才进入退出阶段
    if (shown.value) {
      exiting.value = true;
      hideTimer = setTimeout(() => {
        shown.value = false;
        exiting.value = false;
        hideTimer = undefined;
      }, props.fadeDuration * 1_000);
    }
  },
  { immediate: true },
);

// 扩散半径需完全覆盖容器对角线，否则四角会残留一圈。
// 在 data-masking 挂上之后再写半径，这样自定义属性一定是从 0 变到目标值，
// transition 才真正插值。
watch(
  [exiting, isCircle],
  ([isExiting, circle]) => {
    if (!isExiting || !circle || typeof window === 'undefined') {
      maskRadius.value = 0;
      return;
    }
    const rect = rootRef.value?.getBoundingClientRect();
    const width = rect?.width || window.innerWidth;
    const height = rect?.height || window.innerHeight;
    maskRadius.value = Math.ceil(Math.hypot(width, height) / 2) + 50;
  },
  { flush: 'post' },
);

onBeforeUnmount(() => {
  if (showTimer !== undefined) clearTimeout(showTimer);
  if (hideTimer !== undefined) clearTimeout(hideTimer);
});

const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const rootClass = computed<ClassValue>(() => [
  'animal-loading',
  isCircle.value ? 'animal-loading--circle' : 'animal-loading--snow',
  attrs['class'] as ClassValue,
]);

// 内部动态样式在前，使用方 style 在后，逐个属性覆盖（§6.7）。
const rootStyle = computed<StyleValue>(() => {
  const style: Record<string, string | number> = { zIndex: props.zIndex };
  if (isCircle.value) {
    style['--animal-loading-mask-duration'] = `${props.fadeDuration}s`;
    style['--animal-loading-mask-r'] = `${maskRadius.value}px`;
  }
  if (exiting.value && !isCircle.value) {
    style['transitionDuration'] = `${props.fadeDuration}s`;
  }
  return [style, attrs['style'] as StyleValue];
});
</script>

<template>
  <div
    v-if="shown"
    ref="rootRef"
    v-bind="rootAttrs"
    :class="rootClass"
    :style="rootStyle"
    data-part="root"
    :data-exiting="exiting ? '' : undefined"
    :data-masking="exiting && isCircle ? '' : undefined"
    role="status"
  >
    <template v-if="isCircle">
      <div v-if="showBoat" data-part="sailboat" class="animal-loading__sailboat">
        <svg
          class="animal-loading__sailboat-svg"
          viewBox="0 0 48 48"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          stroke="#2A2A2A"
          stroke-width="3.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          role="presentation"
          style="display: block; width: 100%; height: auto"
        >
          <g :transform="BOAT_TRANSFORM">
            <g data-part="boat" class="animal-loading__boat">
              <path d="M22.08 9.64 L 22.08 27.83 L 9.64 27.83 Z" fill="#E76F51" />
              <path d="M25.92 6.76 L 25.92 27.83 L 39.32 27.83 Z" fill="#FAEDCD" />
              <path d="M24 4.85 L 24 29.75" stroke="#2A2A2A" stroke-width="3" />
              <path d="M7.72 31.66 L 40.28 31.66 L 35.49 39.32 L 12.51 39.32 Z" fill="#8B5E3C" />
              <circle cx="29.75" cy="17.3" r="1.53" fill="#E76F51" stroke="none" />
            </g>
          </g>

          <!--
            嵌套 <svg> 就是裁剪窗口：默认 overflow: hidden，viewBox 与 x/width 使用同一套
            用户单位，因此等价于原版那个矩形 clipPath —— 但不需要 id，也就不必为每个实例
            生成唯一标识（见契约 loading.ts 的裁决记录）。
          -->
          <svg
            :x="WAVE_WINDOW_X"
            :y="0"
            :width="WAVE_WINDOW_W"
            :height="48"
            :viewBox="WAVE_VIEW_BOX"
          >
            <g :transform="`translate(0 ${WAVE_DROP})`">
              <g data-part="wave" class="animal-loading__wave" :style="WAVE_STYLE">
                <path
                  v-for="offset in WAVE_OFFSETS"
                  :key="offset"
                  :d="WAVE_PATH"
                  :transform="`translate(${offset} 0)`"
                  stroke="#2A9D8F"
                  stroke-width="1.9"
                  fill="none"
                />
              </g>
            </g>
          </svg>
        </svg>
      </div>
    </template>

    <template v-else>
      <div data-part="snow" class="animal-loading__snow" aria-hidden="true">
        <span
          v-for="(flake, index) in FLAKES"
          :key="index"
          data-part="flake"
          class="animal-loading__flake"
          :style="{
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            left: flake.left,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
          }"
        />
      </div>
      <span data-part="vignette" class="animal-loading__vignette" aria-hidden="true" />
    </template>

    <div v-if="tip !== undefined || $slots['tip']" data-part="tip" class="animal-loading__tip">
      <slot name="tip">
        <component :is="TipNode" />
      </slot>
    </div>
    <span v-else data-part="srOnly" class="animal-loading__sr-only">加载中</span>
  </div>
</template>
