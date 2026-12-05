'use client';

import { createFormStore, type FormInstance } from '@animal-island/core';
import { useRef } from 'react';

/**
 * 创建表单实例。
 *
 * 返回元组与上游一致（`const [form] = Form.useForm()`），实例本身来自 core，
 * 与框架无关。实例在组件生命周期内保持不变，回调由 `<Form>` 绑定。
 */
export function useForm(): [FormInstance] {
  const ref = useRef<FormInstance | null>(null);
  if (ref.current === null) {
    ref.current = createFormStore();
  }
  return [ref.current];
}
