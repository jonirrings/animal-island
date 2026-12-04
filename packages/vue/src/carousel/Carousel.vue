<script setup lang="ts">
import { carouselClamp, carouselNormalize, fillTemplate } from '@animal-island/core';
import { computed, ref, useAttrs, watchEffect } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { CarouselEmits, CarouselProps } from './types.js';

defineOptions({ name: 'Carousel', inheritAttrs: false });

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
// onKeydown 也单独取出：父级要先于组件处理，才能用 preventDefault 拦截导航。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  delete rest['onKeydown'];
  return rest;
});

const props = withDefaults(defineProps<CarouselProps>(), {
  activeIndex: undefined,
  defaultActiveIndex: 0,
  autoplay: false,
  interval: 3_000,
  loop: true,
  showArrows: true,
  showDots: true,
  pauseOnHover: true,
  messages: undefined,
});

const emit = defineEmits<CarouselEmits>();

const text = useScopedMessages('carousel', () => props.messages);

const innerIndex = ref(props.defaultActiveIndex);
const hoverPaused = ref(false);
const focusPaused = ref(false);
const rotationPaused = ref(false);

const lastIndex = computed(() => Math.max(props.items.length - 1, 0));
const currentIndex = computed(() =>
  carouselClamp(props.activeIndex ?? innerIndex.value, props.items.length),
);
const paused = computed(() => hoverPaused.value || focusPaused.value || rotationPaused.value);
const hasControls = computed(() => props.items.length > 1);

function goTo(nextIndex: number) {
  if (props.items.length === 0) return;
  const target = carouselNormalize(nextIndex, props.items.length, props.loop);
  if (target === currentIndex.value) return;
  if (props.activeIndex === undefined) innerIndex.value = target;
  emit('update:activeIndex', target);
  emit('change', target);
}

// flush: 'post'：首帧渲染之后再起表，避免在 setup 阶段触发副作用。
watchEffect(
  (onCleanup) => {
    if (!props.autoplay || paused.value || props.items.length < 2) return;
    const index = currentIndex.value;
    const timer = window.setInterval(
      () => goTo(index + 1),
      Math.max(props.interval, 1_000),
    );
    onCleanup(() => window.clearInterval(timer));
  },
  { flush: 'post' },
);

function handleKeyDown(event: KeyboardEvent) {
  const parent = attrs['onKeydown'];
  if (Array.isArray(parent)) {
    for (const handler of parent) handler(event);
  } else if (typeof parent === 'function') {
    parent(event);
  }
  if (event.defaultPrevented) return;
  const { key } = event;
  if (key === 'ArrowLeft') goTo(currentIndex.value - 1);
  else if (key === 'ArrowRight') goTo(currentIndex.value + 1);
  else if (key === 'Home') goTo(0);
  else if (key === 'End') goTo(lastIndex.value);
  else return;
  event.preventDefault();
}

function handleFocusIn(event: FocusEvent) {
  const current = event.currentTarget as Node | null;
  if (current && !current.contains(event.relatedTarget as Node | null)) {
    focusPaused.value = true;
  }
}

function handleFocusOut(event: FocusEvent) {
  const current = event.currentTarget as Node | null;
  if (current && !current.contains(event.relatedTarget as Node | null)) {
    focusPaused.value = false;
  }
}

function toggleRotation() {
  if (paused.value) {
    hoverPaused.value = false;
    focusPaused.value = false;
    rotationPaused.value = false;
  } else {
    rotationPaused.value = true;
  }
}
</script>

<template>
  <section
    v-bind="rootAttrs"
    :class="['animal-carousel', attrs.class]"
    :style="attrs.style"
    data-part="root"
    role="region"
    aria-roledescription="carousel"
    :aria-label="text.ariaLabel"
    tabindex="0"
    @keydown="handleKeyDown"
    @mouseenter="props.pauseOnHover && (hoverPaused = true)"
    @mouseleave="hoverPaused = false"
    @focusin="handleFocusIn"
    @focusout="handleFocusOut"
  >
    <button
      v-if="hasControls && props.autoplay"
      type="button"
      data-part="rotationControl"
      class="animal-carousel__rotation-control"
      :aria-label="paused ? text.resumeAutoplay : text.pauseAutoplay"
      @click="toggleRotation"
    >
      {{ paused ? text.play : text.pause }}
    </button>

    <div data-part="viewport" class="animal-carousel__viewport">
      <div
        v-for="(item, index) in props.items"
        :key="index"
        data-part="slide"
        :data-active="index === currentIndex ? '' : undefined"
        class="animal-carousel__slide"
        role="group"
        aria-roledescription="slide"
        :aria-label="fillTemplate(text.slideLabel, { index: index + 1, total: props.items.length })"
        :aria-hidden="index !== currentIndex"
      >
        <component :is="item" />
      </div>
    </div>

    <template v-if="hasControls && props.showArrows">
      <button
        type="button"
        data-part="prev"
        class="animal-carousel__prev animal-carousel__arrow"
        :aria-label="text.previous"
        :disabled="!props.loop && currentIndex === 0"
        @click="goTo(currentIndex - 1)"
      />
      <button
        type="button"
        data-part="next"
        class="animal-carousel__next animal-carousel__arrow"
        :aria-label="text.next"
        :disabled="!props.loop && currentIndex === lastIndex"
        @click="goTo(currentIndex + 1)"
      />
    </template>

    <div
      v-if="hasControls && props.showDots"
      data-part="dots"
      class="animal-carousel__dots"
      role="group"
      :aria-label="text.dotsLabel"
    >
      <button
        v-for="(_, index) in props.items"
        :key="index"
        type="button"
        data-part="dot"
        :data-active="index === currentIndex ? '' : undefined"
        class="animal-carousel__dot"
        :aria-label="fillTemplate(text.dotLabel, { index: index + 1 })"
        :aria-current="index === currentIndex ? 'true' : undefined"
        @click="goTo(index)"
      />
    </div>
  </section>
</template>
