import type { FormStore } from '@animal-island/core';
import { createContext } from 'react';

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

export const FormContext = createContext<FormContextValue | null>(null);
