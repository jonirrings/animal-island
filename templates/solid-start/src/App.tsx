import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/solid';
import { createSignal } from 'solid-js';

/**
 * 模板示例：一个表单（校验 + 提交）与一张图，覆盖组件包的主要使用路径。
 *
 * 字段对象是跨框架的主路径：`FormItem` 的 children 是函数，拿到 `field`
 * 后自己决定绑到哪个控件上。Solid 的 children 是已求值的元素，无法像
 * React 那样把 props 回填进去 —— 契约里写明的四条框架差异之一。
 */

const series = [{ name: '访问量', data: [120, 200, 150, 280] }];
const categories = ['一月', '二月', '三月', '四月'];

export function App() {
  const [submitted, setSubmitted] = createSignal('');
  const [failed, setFailed] = createSignal('');

  return (
    <main class="template-shell">
      {/*
       * 契约里 Title 的可见文本走 children（四个框架一致，没有 `label` prop）；
       * 直接写 `label="…"` 只会在 Svelte 里落成一个无意义属性、在 TS 里报错。
       */}
      <Title>Animal Island × Solid</Title>

      <Form
        requiredMark
        labelCol={{ span: 6 }}
        wrapperCol={{ span: 14 }}
        style={{ 'max-width': '480px', 'margin-top': '24px' }}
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

        <FormItem name="age" label="年龄" rules={[{ type: 'number', min: 18, message: '需年满 18 岁' }]}>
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

      {submitted() ? <p class="template-result">提交成功：{submitted()}</p> : null}
      {failed() ? <p class="template-result template-result--error">未通过：{failed()}</p> : null}

      <div style={{ 'margin-top': '40px' }}>
        <Chart
          type="column"
          title="月度访问"
          series={series}
          categories={categories}
          height={240}
          showLabels
        />
      </div>
    </main>
  );
}
