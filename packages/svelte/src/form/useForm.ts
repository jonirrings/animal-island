import { createFormStore, type FormInstance } from '@animal-island/core';

/**
 * 创建表单实例。
 *
 * 与 React / Solid 不同，Svelte 直接返回实例而不是 `[form]` 元组（契约 decision）：
 * Svelte 没有「解构 hook 返回值」的惯例，且 `<script>` 每次组件实例只执行一次。
 * 实例本身来自 core，与框架无关；回调由 `<Form>` 绑定。
 */
export function useForm(): FormInstance {
  return createFormStore();
}
