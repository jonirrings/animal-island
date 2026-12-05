/**
 * Form 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Form 页面：布局、栅格与校验。
 * 字段值由 `@animal-island/core` 的 store 驱动；示例只演示使用方要写的部分。
 */

import { Button, Form, FormItem, Input } from '@animal-island/react';
import { useState } from 'react';
import { label } from './shared';

const rules = {
  username: [{ required: true }],
  age: [{ type: 'number' as const, min: 18, message: '需年满 18 岁' }],
};

export default function FormExample() {
  const [result, setResult] = useState('');

  return (
    <>
      {label('基础用法 — labelCol / wrapperCol 走 24 列栅格，提交时校验')}
      <Form
        requiredMark
        labelCol={{ span: 6 }}
        wrapperCol={{ span: 14 }}
        style={{ maxWidth: 480 }}
        onFinish={(values) => setResult(JSON.stringify(values))}
      >
        <FormItem name="username" label="用户名" rules={rules.username}>
          {(field) => (
            <Input
              id={field.id}
              value={String(field.value ?? '')}
              status={field.status === 'error' ? 'error' : undefined}
              onChange={field.onChange}
            />
          )}
        </FormItem>
        <FormItem name="age" label="年龄" rules={rules.age}>
          {(field) => (
            <Input
              id={field.id}
              value={String(field.value ?? '')}
              status={field.status === 'error' ? 'error' : undefined}
              onChange={field.onChange}
            />
          )}
        </FormItem>
        <FormItem wrapperCol={{ offset: 6, span: 14 }}>
          <Button type="primary" htmlType="submit">
            提交
          </Button>
        </FormItem>
      </Form>
      {result ? <p className="docs-demo__label">onFinish: {result}</p> : null}

      {label('vertical — 标签在上，适合窄容器')}
      <Form layout="vertical" requiredMark style={{ maxWidth: 320 }}>
        <FormItem name="email" label="邮箱" rules={[{ required: true }, { type: 'email' }]}>
          {(field) => (
            <Input
              id={field.id}
              value={String(field.value ?? '')}
              status={field.status === 'error' ? 'error' : undefined}
              onChange={field.onChange}
            />
          )}
        </FormItem>
        <FormItem>
          <Button type="primary" htmlType="submit">
            提交
          </Button>
        </FormItem>
      </Form>

      {label('初始值 + 重置：initialValues 只在内容变化时同步，reset 回到它')}
      <Form
        requiredMark
        initialValues={{ username: 'tom' }}
        style={{ maxWidth: 480 }}
        onFinish={() => setResult('提交成功')}
      >
        <FormItem name="username" label="用户名" rules={rules.username}>
          {(field) => (
            <Input
              id={field.id}
              value={String(field.value ?? '')}
              onChange={field.onChange}
            />
          )}
        </FormItem>
        <FormItem>
          <Button htmlType="submit">提交</Button> <Button htmlType="reset">重置</Button>
        </FormItem>
      </Form>
    </>
  );
}
