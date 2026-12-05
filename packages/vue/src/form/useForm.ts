import { createFormStore, type FormInstance } from '@animal-island/core';

/**
 * 创建表单实例。
 *
 * 与 React / Solid 的元组写法不同，Vue 直接返回实例（契约 decision）：
 * `const form = useForm()`。实例本身来自 core，与框架无关；回调由 `<Form>` 绑定。
 */
export function useForm(): FormInstance {
  return createFormStore();
}
