/**
 * Form 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Form 页面：布局、栅格与校验。
 * 字段值由 `@animal-island/core` 的 store 驱动；示例只演示使用方要写的部分。
 *
 * Solid 的 children 是已求值的元素，无法回填 props，因此主路径是函数式 children。
 */

import { Button, Form, FormItem, Input, type FormField } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import { label } from './shared';

export default function FormExample() {
  const [result, setResult] = createSignal('');
  const [emailResult, setEmailResult] = createSignal('');

  const textField = (field: FormField) => (
    <Input
      id={field.id}
      value={String(field.value ?? '')}
      status={field.status === 'error' ? 'error' : undefined}
      aria-errormessage={field['aria-errormessage']}
      onChange={(value: string) => field.onChange(value)}
    />
  );

  return (
    <>
      {label('基础用法 — labelCol / wrapperCol 走 24 列栅格，提交时校验')}
      <Form
        requiredMark
        labelCol={{ span: 6 }}
        wrapperCol={{ span: 14 }}
        style={{ 'max-width': '480px' }}
        onFinish={(values) => setResult(JSON.stringify(values))}
      >
        <FormItem name="username" label="用户名" rules={[{ required: true }]}>
          {(field) => textField(field)}
        </FormItem>
        <FormItem
          name="age"
          label="年龄"
          rules={[{ type: 'number', min: 18, message: '需年满 18 岁' }]}
        >
          {(field) => textField(field)}
        </FormItem>
        <FormItem wrapperCol={{ offset: 6, span: 14 }}>
          <Button type="primary" htmlType="submit">
            提交
          </Button>
        </FormItem>
      </Form>
      {result() ? label(`onFinish: ${result()}`) : null}

      {label('vertical — 标签在上，适合窄容器')}
      <Form
        layout="vertical"
        requiredMark
        style={{ 'max-width': '320px' }}
        onFinish={(values) => setEmailResult(JSON.stringify(values))}
      >
        <FormItem name="email" label="邮箱" rules={[{ required: true }, { type: 'email' }]}>
          {(field) => textField(field)}
        </FormItem>
        <FormItem>
          <Button type="primary" htmlType="submit">
            提交
          </Button>
        </FormItem>
      </Form>
      {emailResult() ? label(`onFinish: ${emailResult()}`) : null}

      {label('初始值 + 重置：initialValues 只在内容变化时同步，reset 回到它')}
      <Form requiredMark initialValues={{ username: 'tom' }} style={{ 'max-width': '480px' }}>
        <FormItem name="username" label="用户名" rules={[{ required: true }]}>
          {(field) => textField(field)}
        </FormItem>
        <FormItem>
          <Button htmlType="submit">提交</Button> <Button htmlType="reset">重置</Button>
        </FormItem>
      </Form>
    </>
  );
}
