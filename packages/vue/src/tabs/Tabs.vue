<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useInstanceId } from '../internal/id.js';
import { nodeRenderer } from '../internal/render.js';
import type { TabItem, TabsEmits, TabsProps } from './types.js';

defineOptions({ name: 'Tabs' });

const props = withDefaults(defineProps<TabsProps>(), {
  activeKey: undefined,
  defaultActiveKey: undefined,
  shadow: true,
  ariaLabel: undefined,
});

const emit = defineEmits<TabsEmits>();

/** v-model；activeKey 优先。 */
const model = defineModel<string>();

const innerKey = ref(props.defaultActiveKey ?? props.items[0]?.key ?? '');

const currentKey = computed(() => {
  if (props.activeKey !== undefined) return props.activeKey;
  if (model.value !== undefined) return model.value;
  return innerKey.value;
});

const activeItem = computed(() => props.items.find((item) => item.key === currentKey.value));

const instanceId = useInstanceId('animal-tabs');
const tabId = (key: string) => `${instanceId}-tab-${key}`;
const panelId = (key: string) => `${instanceId}-panel-${key}`;

const tabRefs = new Map<string, HTMLButtonElement>();

function setTabRef(key: string, element: Element | null) {
  if (element instanceof HTMLButtonElement) tabRefs.set(key, element);
  else tabRefs.delete(key);
}

function select(key: string) {
  if (props.activeKey === undefined && model.value === undefined) innerKey.value = key;
  model.value = key;
  emit('change', key);
}

function handleKeyDown(event: KeyboardEvent) {
  const { key } = event;
  if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;

  event.preventDefault();
  const index = props.items.findIndex((item) => item.key === currentKey.value);
  if (index < 0) return;

  let nextIndex = index;
  if (key === 'ArrowRight') nextIndex = (index + 1) % props.items.length;
  else if (key === 'ArrowLeft') nextIndex = (index - 1 + props.items.length) % props.items.length;
  else if (key === 'Home') nextIndex = 0;
  else nextIndex = props.items.length - 1;

  const nextKey = props.items[nextIndex]?.key;
  if (nextKey === undefined) return;

  select(nextKey);
  tabRefs.get(nextKey)?.focus();
}

// items 换掉后，非受控且旧 key 已不存在时回到第一项
watch(
  () => props.items,
  (list) => {
    if (props.activeKey !== undefined || model.value !== undefined) return;
    if (!list.some((item) => item.key === innerKey.value)) innerKey.value = list[0]?.key ?? '';
  },
);

const labelOf = (item: TabItem) => nodeRenderer(() => item.label);
const contentOf = (item: TabItem) => nodeRenderer(() => item.children);
</script>

<template>
  <div class="animal-tabs" data-part="root" :data-shadow="shadow ? '' : undefined">
    <div
      class="animal-tabs__list"
      data-part="list"
      role="tablist"
      :aria-label="ariaLabel"
      aria-orientation="horizontal"
      @keydown="handleKeyDown"
    >
      <button
        v-for="item in items"
        :key="item.key"
        :ref="(element) => setTabRef(item.key, element as Element | null)"
        :id="tabId(item.key)"
        type="button"
        class="animal-tabs__tab"
        data-part="tab"
        role="tab"
        :aria-selected="item.key === currentKey"
        :aria-controls="panelId(item.key)"
        :tabindex="item.key === currentKey ? 0 : -1"
        @click="select(item.key)"
      >
        <span class="animal-tabs__tab-icon" data-part="tabIcon" aria-hidden="true">
          {{ item.key === currentKey ? '●' : '○' }}
        </span>
        <span class="animal-tabs__tab-label" data-part="tabLabel">
          <component :is="labelOf(item)" />
        </span>
      </button>
    </div>

    <div
      class="animal-tabs__panel"
      data-part="panel"
      role="tabpanel"
      :id="activeItem ? panelId(activeItem.key) : undefined"
      :aria-labelledby="activeItem ? tabId(activeItem.key) : undefined"
      tabindex="0"
    >
      <div class="animal-tabs__panel-inner" data-part="panelInner">
        <component :is="contentOf(activeItem)" v-if="activeItem" />
      </div>
    </div>
  </div>
</template>
