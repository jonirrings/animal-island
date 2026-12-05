<script setup lang="ts">
/**
 * 模板示例：一个表单（校验 + 提交）与一张图，覆盖组件包的主要使用路径。
 *
 * 字段对象是跨框架的主路径：`<template #default="field">` 拿到 `field` 后
 * 自己决定绑到哪个控件上。Vue 的 `Input` 受控值是 `modelValue`（`defineModel`），
 * 不是 `value`；插槽里已经展开了字段对象，FormItem 不会再自动注入一遍。
 */
import type { ChartSeries } from '@animal-island/vue';
// 根入口没有 re-export ValidateInfo，表单子路径有（`@animal-island/vue/form`）。
import type { ValidateInfo } from '@animal-island/vue/form';
import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/vue';
import { ref } from 'vue';

const submitted = ref<string | null>(null);
const failed = ref<string | null>(null);
const selected = ref('未选择');

const series: ChartSeries[] = [{ name: '访问量', data: [120, 200, 150, 280] }];
const months = ['一月', '二月', '三月', '四月'];

function handleFinish(values: Record<string, unknown>): void {
  submitted.value = JSON.stringify(values);
  failed.value = null;
}

function handleFinishFailed(info: ValidateInfo): void {
  failed.value = info.errorFields.map((field) => String(field.name)).join(', ');
  submitted.value = null;
}
</script>

<template>
  <!-- Vue 版 Title 的文案走默认插槽（与 React / Svelte / Solid 契约一致）。 -->
  <Title size="large">Animal Island × Nuxt</Title>

  <Form
    required-mark
    :label-col="{ span: 6 }"
    :wrapper-col="{ span: 14 }"
    style="max-width: 480px; margin-top: 24px"
    @finish="handleFinish"
    @finish-failed="handleFinishFailed"
  >
    <FormItem name="username" label="用户名" :rules="[{ required: true }]">
      <template #default="field">
        <Input
          :model-value="String(field.value ?? '')"
          :status="field.status === 'error' ? 'error' : undefined"
          @update:model-value="field.onChange"
        />
      </template>
    </FormItem>

    <FormItem
      name="age"
      label="年龄"
      :rules="[{ type: 'number', min: 18, message: '需年满 18 岁' }]"
    >
      <template #default="field">
        <Input
          :model-value="String(field.value ?? '')"
          :status="field.status === 'error' ? 'error' : undefined"
          @update:model-value="field.onChange"
        />
      </template>
    </FormItem>

    <FormItem :wrapper-col="{ offset: 6, span: 14 }">
      <Button type="primary" html-type="submit">提交</Button>
      <Button html-type="reset">重置</Button>
    </FormItem>
  </Form>

  <p v-if="submitted" class="result">提交成功：{{ submitted }}</p>
  <p v-if="failed" class="result result--error">未通过：{{ failed }}</p>

  <div style="margin-top: 40px">
    <Chart
      type="column"
      title="月度访问"
      :series="series"
      :categories="months"
      :height="240"
      show-labels
      @datum-click="(datum) => (selected = `${datum.name}：${datum.value}`)"
    />
    <p class="result">选中：{{ selected }}</p>
  </div>
</template>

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
