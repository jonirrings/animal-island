<script setup lang="ts">
import { NoDataIcon, SearchIcon } from '@animal-island/vue-icons';
import { computed, isVNode, useSlots } from 'vue';

import type { NoDataProps } from './types.js';

defineOptions({ name: 'NoData' });

const props = withDefaults(defineProps<NoDataProps>(), {
  variant: 'default',
  size: 'medium',
  title: undefined,
  description: undefined,
  icon: undefined,
  extra: undefined,
  bordered: false,
});

defineSlots<{
  /** 操作区的简写；extra 属性优先于它 */
  default?: () => unknown;
  /** 自定义装饰图标；优先于 icon 属性 */
  icon?: () => unknown;
}>();

const slots = useSlots();

const heading = computed(() =>
  props.title === undefined
    ? props.variant === 'search'
      ? '没有找到相关结果'
      : '暂无数据'
    : props.title,
);
const headingVisible = computed(() => heading.value !== null && heading.value !== false);

const descriptionVisible = computed(
  () => props.description !== null && props.description !== undefined && props.description !== false,
);

const sceneIcon = computed(() => (props.variant === 'search' ? SearchIcon : NoDataIcon));
const hasCustomIcon = computed(
  () => Boolean(slots['icon']) || (props.icon !== undefined && props.icon !== null && props.icon !== false),
);
const artworkVisible = computed(() => props.icon !== null && props.icon !== false);

const actionsVisible = computed(() => {
  if (props.extra !== undefined) return props.extra !== null && props.extra !== false;
  return Boolean(slots['default']);
});
</script>

<template>
  <div
    class="animal-no-data"
    :class="[`animal-no-data--${size}`, `animal-no-data--${variant}`]"
    data-part="root"
    :data-bordered="bordered ? '' : undefined"
  >
    <div
      v-if="artworkVisible"
      class="animal-no-data__artwork"
      data-part="artwork"
      :data-custom-icon="hasCustomIcon ? '' : undefined"
      aria-hidden="true"
    >
      <template v-if="hasCustomIcon">
        <span class="animal-no-data__symbol" data-part="symbol">
          <slot name="icon">
            <component :is="props.icon" v-if="isVNode(props.icon)" />
          </slot>
        </span>
      </template>
      <span v-else class="animal-no-data__scene-icon" data-part="sceneIcon">
        <component :is="sceneIcon" />
      </span>
    </div>

    <div v-if="headingVisible" class="animal-no-data__title" data-part="title">
      <component :is="heading" v-if="isVNode(heading)" />
      <span v-else>{{ heading }}</span>
    </div>

    <div v-if="descriptionVisible" class="animal-no-data__description" data-part="description">
      <component :is="props.description" v-if="isVNode(props.description)" />
      <span v-else>{{ props.description }}</span>
    </div>

    <div v-if="actionsVisible" class="animal-no-data__actions" data-part="actions">
      <slot v-if="props.extra === undefined" />
      <component :is="props.extra" v-else-if="isVNode(props.extra)" />
      <span v-else>{{ props.extra }}</span>
    </div>
  </div>
</template>
