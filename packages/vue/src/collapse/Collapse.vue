<script setup lang="ts">
import { emitChange, isControlled, resolveValue, toggleValue } from '@animal-island/core';
import { FishIcon } from '@animal-island/vue-icons';
import { computed, ref } from 'vue';

import { useInstanceId } from '../internal/id.js';
import { nodeRenderer } from '../internal/render.js';
import type { CollapseEmits, CollapseProps } from './types.js';

defineOptions({ name: 'Collapse' });

const props = withDefaults(defineProps<CollapseProps>(), {
  // Vue 会把缺省的 Boolean prop 转成 false；受控判定依赖「未传 = undefined」，
  // 因此显式声明默认值，跳过 Boolean casting。
  expanded: undefined,
  defaultExpanded: false,
  disabled: false,
});

const emit = defineEmits<CollapseEmits>();

const innerExpanded = ref(props.defaultExpanded);
const controlled = computed(() => isControlled(props.expanded));
const current = computed(() => resolveValue(props.expanded, innerExpanded.value));

const instanceId = useInstanceId('animal-collapse');
const headerId = `${instanceId}-header`;
const panelId = `${instanceId}-panel`;

const QuestionNode = nodeRenderer(() => props.question);
const AnswerNode = nodeRenderer(() => props.answer);

function handleToggle() {
  if (props.disabled) return;

  const next = toggleValue(current.value);
  if (!controlled.value) innerExpanded.value = next;

  // v-model:expanded 语法糖；受控时由父级写回 expanded。
  emit('update:expanded', next);
  emitChange(next, (value, details) => emit('expanded-change', value, details));
}
</script>

<template>
  <div
    class="animal-collapse"
    data-part="root"
    :data-state="current ? 'open' : 'closed'"
    :data-disabled="disabled ? '' : undefined"
  >
    <button
      :id="headerId"
      type="button"
      class="animal-collapse__header"
      data-part="header"
      :disabled="disabled"
      :aria-expanded="current"
      :aria-controls="panelId"
      @click="handleToggle"
    >
      <span class="animal-collapse__icon" data-part="icon" aria-hidden="true">
        {{ current ? '−' : '+' }}
      </span>
      <span class="animal-collapse__title" data-part="title">
        <component :is="QuestionNode" />
      </span>
      <span class="animal-collapse__decoration" data-part="decoration" aria-hidden="true">
        <FishIcon :size="20" />
      </span>
    </button>
    <div
      :id="panelId"
      class="animal-collapse__panel"
      data-part="panel"
      role="region"
      :aria-labelledby="headerId"
    >
      <div class="animal-collapse__content" data-part="content">
        <component :is="AnswerNode" />
      </div>
    </div>
  </div>
</template>
