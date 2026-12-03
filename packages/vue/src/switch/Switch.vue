<script setup lang="ts">
import { isControlled } from '@animal-island/core';
import { computed, ref, useAttrs } from 'vue';

import { nodeRenderer } from '../internal/render.js';
import type { SwitchEmits, SwitchProps } from './types.js';

defineOptions({ name: 'Switch', inheritAttrs: false });

const props = withDefaults(defineProps<SwitchProps>(), {
  // 显式 default undefined：否则 Vue 的 Boolean 转换会把缺省的 checked 变成 false，
  // isControlled 就永远判定为受控。
  checked: undefined,
  defaultChecked: false,
  size: 'default',
  disabled: false,
  loading: false,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
});

const emit = defineEmits<SwitchEmits>();

// class / style 由模板显式合并，其余属性原样透传（§6.7）。
const attrs = useAttrs();
const rootAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const innerChecked = ref(props.defaultChecked);
const isChecked = computed(() => (isControlled(props.checked) ? props.checked : innerChecked.value));

const rootClass = computed(() => ['animal-switch', `animal-switch--${props.size}`]);

const innerContent = nodeRenderer(() =>
  isChecked.value ? props.checkedChildren : props.unCheckedChildren,
);

function toggle() {
  if (props.disabled || props.loading) return;

  const next = !isChecked.value;
  if (!isControlled(props.checked)) innerChecked.value = next;
  emit('change', next);
}
</script>

<template>
  <button
    v-bind="rootAttrs"
    :class="[rootClass, attrs.class]"
    :style="attrs.style"
    data-part="root"
    type="button"
    role="switch"
    :aria-checked="isChecked"
    :aria-busy="loading || undefined"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :data-checked="isChecked ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    :data-loading="loading ? '' : undefined"
    :disabled="disabled"
    @click="toggle"
  >
    <span data-part="handle" class="animal-switch__handle">
      <span v-if="loading" data-part="spinner" class="animal-switch__spinner" />
    </span>
    <span data-part="inner" class="animal-switch__inner">
      <component :is="innerContent" />
    </span>
  </button>
</template>
