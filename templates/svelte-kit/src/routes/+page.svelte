<script lang="ts">
  /**
   * 模板示例：一个表单（校验 + 提交）与一张图，覆盖组件包的主要使用路径。
   *
   * 字段对象是跨框架的主路径：`{#snippet children(field)}` 拿到 `field` 后
   * 自己决定绑到哪个控件上。Svelte 的 snippet 不透明，无法像 React 那样
   * 自动往子元素里注入 props —— 这是契约里写明的四条框架差异之一。
   */
  import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/svelte';

  let submitted = $state('');
  let failed = $state('');

  let month = $state('第 3 个月');
  const series = [{ name: '访问量', data: [120, 200, 150, 280] }];
  const months = ['一月', '二月', '三月', '四月'];
</script>

<svelte:head>
  <title>Animal Island · SvelteKit</title>
</svelte:head>

<Title>Animal Island × SvelteKit</Title>

<Form
  requiredMark
  labelCol={{ span: 6 }}
  wrapperCol={{ span: 14 }}
  style="max-width: 480px; margin-top: 24px"
  onFinish={(values) => {
    submitted = JSON.stringify(values);
    failed = '';
  }}
  onFinishFailed={(info) => {
    failed = info.errorFields.map((field) => String(field.name)).join(', ');
    submitted = '';
  }}
>
  <FormItem name="username" label="用户名" rules={[{ required: true }]}>
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>

  <FormItem
    name="age"
    label="年龄"
    rules={[{ type: 'number', min: 18, message: '需年满 18 岁' }]}
  >
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>

  <FormItem wrapperCol={{ offset: 6, span: 14 }}>
    <Button type="primary" htmlType="submit">提交</Button>
    <Button htmlType="reset">重置</Button>
  </FormItem>
</Form>

{#if submitted}
  <p class="result">提交成功：{submitted}</p>
{/if}
{#if failed}
  <p class="result result--error">未通过：{failed}</p>
{/if}

<div style="margin-top: 40px">
  <Chart
    type="column"
    title="月度访问"
    series={series}
    categories={months}
    height={240}
    showLabels
    onDatumClick={(datum) => (month = `${datum.name}：${datum.value}`)}
  />
  <p class="result">选中：{month}</p>
</div>

<style>
  .result {
    margin-top: 12px;
    color: #794f27;
    font-size: 13px;
  }

  .result--error {
    color: #e05a5a;
  }
</style>
