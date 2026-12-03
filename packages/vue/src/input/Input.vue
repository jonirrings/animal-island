<script setup lang="ts">
import { computed, ref } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { InputEmits, InputProps } from './types.js';

defineOptions({ name: 'Input' });

const props = withDefaults(defineProps<InputProps>(), {
  defaultValue: '',
  size: 'middle',
  prefix: undefined,
  suffix: undefined,
  allowClear: false,
  status: undefined,
  shadow: false,
  disabled: false,
  placeholder: undefined,
  type: 'text',
  readonly: false,
  maxLength: undefined,
  messages: undefined,
});

const emit = defineEmits<InputEmits>();

/** v-model；未传时 model.value 为 undefined，走非受控分支。 */
const model = defineModel<string>();

defineSlots<{ prefix?: () => unknown; suffix?: () => unknown }>();

const text = useScopedMessages('input', () => props.messages);

const innerValue = ref(props.defaultValue);
const controlled = computed(() => model.value !== undefined);
const currentValue = computed(() => (controlled.value ? (model.value ?? '') : innerValue.value));
const showClear = computed(() => props.allowClear && currentValue.value !== '' && !props.disabled);

const inputRef = ref<HTMLInputElement | null>(null);

function setValue(next: string) {
  if (!controlled.value) innerValue.value = next;
  model.value = next;
}

function handleInput(event: Event) {
  const next = (event.target as HTMLInputElement).value;
  setValue(next);
  emit('change', next, event);
}

function handleClear() {
  setValue('');
  emit('clear');

  // 派发真实 input 事件，让 change 走与用户输入同一条通道（契约 input.ts）
  const element = inputRef.value;
  if (!element) return;

  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  setter?.call(element, '');
  element.dispatchEvent(new Event('input', { bubbles: true }));
}
</script>

<template>
  <span
    class="animal-input"
    :class="`animal-input--${size}`"
    data-part="root"
    :data-disabled="disabled ? '' : undefined"
    :data-shadow="shadow ? '' : undefined"
    :data-status="status"
  >
    <span v-if="prefix !== undefined || $slots['prefix']" class="animal-input__prefix" data-part="prefix">
      <slot name="prefix">{{ prefix }}</slot>
    </span>

    <input
      ref="inputRef"
      class="animal-input__inner"
      data-part="input"
      :type="type"
      :value="currentValue"
      :disabled="disabled"
      :readonly="readonly"
      :placeholder="placeholder"
      :maxlength="maxLength"
      :aria-invalid="status === 'error' ? 'true' : undefined"
      @input="handleInput"
    />

    <button
      v-if="showClear"
      type="button"
      class="animal-input__clear"
      data-part="clear"
      :aria-label="text.clearAria"
      @click="handleClear"
    >
      ×
    </button>

    <span v-if="suffix !== undefined || $slots['suffix']" class="animal-input__suffix" data-part="suffix">
      <slot name="suffix">{{ suffix }}</slot>
    </span>
  </span>
</template>
