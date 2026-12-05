'use client';

/**
 * 模板示例：一个表单（校验 + 提交）与一张图，覆盖组件包的主要使用路径。
 *
 * 这是客户端组件：`useState` 与 Form 的受控字段都要求客户端运行时。
 * 字段对象是跨框架的主路径 —— `FormItem` 的 children 传函数时拿到
 * `field`，自己决定绑到哪个控件上（React 也支持直接传元素由组件注入，
 * 这里用函数写法以便与 Solid / Svelte 的模板对照）。
 *
 * 注意 `Title` 的契约里文案走 `children`（`label` 是旧 README 的过时写法，
 * 组件并不接受该 prop）。
 */

import { useState } from 'react';
import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/react';

const SERIES = [{ name: '访问量', data: [120, 200, 150, 280] }];
const MONTHS = ['一月', '二月', '三月', '四月'];

export default function Home() {
  const [submitted, setSubmitted] = useState('');
  const [failed, setFailed] = useState('');

  return (
    <>
      <Title>Animal Island × Next.js</Title>

      <Form
        requiredMark
        labelCol={{ span: 6 }}
        wrapperCol={{ span: 14 }}
        style={{ maxWidth: 480, marginTop: 24 }}
        onFinish={(values) => {
          setSubmitted(JSON.stringify(values));
          setFailed('');
        }}
        onFinishFailed={(info) => {
          setFailed(info.errorFields.map((field) => String(field.name)).join(', '));
          setSubmitted('');
        }}
      >
        <FormItem name="username" label="用户名" rules={[{ required: true }]}>
          {(field) => (
            <Input
              id={field.id}
              value={String(field.value ?? '')}
              status={field.status === 'error' ? 'error' : undefined}
              onChange={field.onChange}
            />
          )}
        </FormItem>

        <FormItem
          name="age"
          label="年龄"
          rules={[{ type: 'number', min: 18, message: '需年满 18 岁' }]}
        >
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
          <Button htmlType="reset">重置</Button>
        </FormItem>
      </Form>

      {submitted && <p className="result">提交成功：{submitted}</p>}
      {failed && <p className="result result--error">未通过：{failed}</p>}

      <div style={{ marginTop: 40 }}>
        <Chart type="column" series={SERIES} categories={MONTHS} height={240} />
      </div>
    </>
  );
}
