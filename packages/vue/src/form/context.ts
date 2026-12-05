import type { FormStore } from '@animal-island/core';
import { inject, provide, type ComputedRef, type InjectionKey } from 'vue';

import type { ColProps, FormLabelAlign, FormLayout, FormSize, RequiredMark } from './types.js';

/** Form 向下注入的上下文。FormItem 只从这里读，不直接感知 props。 */
export interface FormContextValue {
  form: FormStore;
  layout: FormLayout;
  labelAlign: FormLabelAlign;
  labelCol: ColProps | undefined;
  wrapperCol: ColProps | undefined;
  size: FormSize;
  disabled: boolean;
  colon: boolean;
  requiredMark: RequiredMark;
}

/**
 * 上下文用 computed 提供：Form 的 props 变化时，FormItem 读到新值。
 * 注入的是 ComputedRef 而不是快照，避免 Form 重渲染后子项仍拿着旧布局。
 */
export const FormContext: InjectionKey<ComputedRef<FormContextValue>> =
  Symbol('animal-island:form');

export function provideFormContext(context: ComputedRef<FormContextValue>): void {
  provide(FormContext, context);
}

export function useFormContext(): ComputedRef<FormContextValue> {
  const context = inject(FormContext, null);
  if (context === null) {
    throw new Error('FormItem 必须放在 <Form> 内使用');
  }
  return context;
}
