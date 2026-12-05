/**
 * Form 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Form 页面：布局、栅格与校验。
 * 字段值由 `@animal-island/core` 的 store 驱动；示例只演示使用方要写的部分。
 *
 * 主路径是字段对象：插槽把 `field` 展开给控件，值的读写都走 `field.onChange`。
 */

import { Button, Form, FormItem, Input, type FormField } from '@animal-island/vue';
import { defineComponent, h, ref, type VNode } from 'vue';
import { lbl } from './shared';

/** 一个「受控输入 + 错误状态」的小工厂：只包住示例里重复的那几行。 */
const textField = (field: FormField) =>
  h(Input, {
    id: field.id,
    // Vue 的 Input 受控值走 modelValue（v-model），不是 value —— 传 value 只会落到根元素的 attr 上
    modelValue: String(field.value ?? ''),
    'onUpdate:modelValue': (value: string | undefined) => field.onChange(value),
    'aria-errormessage': field['aria-errormessage'],
    // 只在错误时传 status：显式传 undefined 会撞上 h() 的重载约束
    ...(field.status === 'error' ? { status: 'error' as const } : {}),
  });

export default defineComponent({
  name: 'FormExample',
  setup() {
    const result = ref('');
    const emailResult = ref('');

    return (): (VNode | null)[] => [
      lbl('基础用法 — labelCol / wrapperCol 走 24 列栅格，提交时校验'),
      h(
        Form,
        {
          requiredMark: true,
          labelCol: { span: 6 },
          wrapperCol: { span: 14 },
          style: { maxWidth: '480px' },
          onFinish: (values: Record<string, unknown>) => {
            result.value = JSON.stringify(values);
          },
        },
        {
          default: () => [
            h(
              FormItem,
              { name: 'username', label: '用户名', rules: [{ required: true }] },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              {
                name: 'age',
                label: '年龄',
                rules: [{ type: 'number', min: 18, message: '需年满 18 岁' }],
              },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              { wrapperCol: { offset: 6, span: 14 } },
              {
                default: () =>
                  h(Button, { type: 'primary', htmlType: 'submit' }, () => '提交'),
              },
            ),
          ],
        },
      ),
      result.value ? lbl(`onFinish: ${result.value}`) : null,

      lbl('vertical — 标签在上，适合窄容器'),
      h(
        Form,
        {
          layout: 'vertical',
          requiredMark: true,
          style: { maxWidth: '320px' },
          onFinish: (values: Record<string, unknown>) => {
            emailResult.value = JSON.stringify(values);
          },
        },
        {
          default: () => [
            h(
              FormItem,
              { name: 'email', label: '邮箱', rules: [{ required: true }, { type: 'email' }] },
              { default: (field: FormField) => textField(field) },
            ),
            h(FormItem, null, {
              default: () => h(Button, { type: 'primary', htmlType: 'submit' }, () => '提交'),
            }),
          ],
        },
      ),
      emailResult.value ? lbl(`onFinish: ${emailResult.value}`) : null,

      lbl('初始值 + 重置：initialValues 只在内容变化时同步，reset 回到它'),
      h(
        Form,
        {
          requiredMark: true,
          initialValues: { username: 'tom' },
          style: { maxWidth: '480px' },
        },
        {
          default: () => [
            h(
              FormItem,
              { name: 'username', label: '用户名', rules: [{ required: true }] },
              { default: (field: FormField) => textField(field) },
            ),
            h(FormItem, null, {
              default: () => [
                h(Button, { htmlType: 'submit' }, () => '提交'),
                h(Button, { htmlType: 'reset' }, () => '重置'),
              ],
            }),
          ],
        },
      ),
    ];
  },
});
