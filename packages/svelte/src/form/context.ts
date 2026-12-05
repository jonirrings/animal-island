import type { FormStore } from '@animal-island/core';
import { getContext, setContext } from 'svelte';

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

export const FORM_CONTEXT_KEY = Symbol('animal-island.form');

/** 在 Form 初始化期间写入上下文；等价于 React 的 <FormContext.Provider>。 */
export function provideFormContext(value: FormContextValue): FormContextValue {
  setContext(FORM_CONTEXT_KEY, value);
  return value;
}

export function useFormContext(): FormContextValue | undefined {
  return getContext<FormContextValue | undefined>(FORM_CONTEXT_KEY);
}
