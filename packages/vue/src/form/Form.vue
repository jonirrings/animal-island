<script setup lang="ts">
import { computed, useAttrs, watchEffect } from 'vue';
import type { ClassValue } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import { provideFormContext, type FormContextValue } from './context.js';
import type { FormProps } from './types.js';
import { useForm } from './useForm.js';

defineOptions({ name: 'Form', inheritAttrs: false });

const props = withDefaults(defineProps<FormProps>(), {
  form: undefined,
  initialValues: undefined,
  layout: 'horizontal',
  labelAlign: undefined,
  labelCol: undefined,
  wrapperCol: undefined,
  size: 'middle',
  disabled: false,
  colon: true,
  requiredMark: false,
  onFinish: undefined,
  onFinishFailed: undefined,
  onValuesChange: undefined,
  onReset: undefined,
  messages: undefined,
  className: undefined,
  style: undefined,
});

const attrs = useAttrs();
const defaultForm = useForm();
const form = computed(() => props.form ?? defaultForm);
const text = useScopedMessages('form', () => props.messages);

/** 每次渲染同步回调与文案：实例不重建，回调始终是最新的那份。 */
watchEffect(() => {
  form.value.bindCallbacks({
    onFinish: props.onFinish,
    onFinishFailed: props.onFinishFailed,
    onValuesChange: props.onValuesChange,
    messages: text.value,
  });
});

/**
 * initialValues 只在「内容」真正变化时写入。父组件因其它状态重渲染时
 * 常会传一个同内容的新对象；直接同步会把用户已经输入的值清空。
 */
let lastInitialKey: string | undefined;
watchEffect(() => {
  const initial = props.initialValues;
  if (!initial) return;
  const key = JSON.stringify(initial);
  if (key === lastInitialKey) return;
  lastInitialKey = key;
  form.value.setFieldsValue(initial);
});

const resolvedAlign = computed(
  () => props.labelAlign ?? (props.layout === 'horizontal' ? 'right' : 'left'),
);

const context = computed<FormContextValue>(() => ({
  form: form.value,
  layout: props.layout,
  labelAlign: resolvedAlign.value,
  labelCol: props.labelCol,
  wrapperCol: props.wrapperCol,
  size: props.size,
  disabled: props.disabled,
  colon: props.colon,
  requiredMark: props.requiredMark,
}));

provideFormContext(context);

const rootClass = computed<ClassValue>(() => [
  'animal-form',
  `animal-form--${props.layout}`,
  `animal-form--${props.size}`,
  props.className,
  attrs['class'] as ClassValue,
]);

const passedAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  // 原生 submit / reset 由组件接管；使用方的同名监听不参与透传。
  delete rest['onSubmit'];
  delete rest['onReset'];
  return rest;
});

function handleSubmit(): void {
  form.value.submit();
}

function handleReset(event: Event): void {
  // 阻止原生 reset 直接清空 DOM：字段值由 store 驱动，
  // 原生清空会与 store 里 restore 出来的初始值打架。
  event.preventDefault();
  form.value.resetFields();
  props.onReset?.(event);
}
</script>

<template>
  <form
    v-bind="passedAttrs"
    :class="rootClass"
    :style="style"
    :data-disabled="disabled ? '' : undefined"
    @submit.prevent="handleSubmit"
    @reset="handleReset"
  >
    <slot />
  </form>
</template>
