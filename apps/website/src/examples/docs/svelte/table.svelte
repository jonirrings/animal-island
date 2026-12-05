<script lang="ts">
  /**
   * Table 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Table 页面：斑马纹 / 加载状态开关、带
   * 自定义 render 的爱好列，以及客户端分页。另附隐藏表头与滚动容器两种配置。
   * Svelte 的 render 只能返回字符串或数字，爱好列因此是纯文本。
   */
  import { Button, Table } from '@animal-island/svelte';

  const columns = [
    { title: '岛民', dataIndex: 'name', width: 120 },
    { title: '年龄', dataIndex: 'age', width: 80, align: 'center' as const },
    { title: '岛屿', dataIndex: 'island' },
    { title: '喜欢的水果', dataIndex: 'fruit' },
    { title: '爱好', dataIndex: 'hobby', render: (value: unknown) => String(value) },
  ];

  const islanders = [
    { key: '1', name: 'Mochi', age: 26, island: '彩虹岛', fruit: '苹果', hobby: '音乐' },
    { key: '2', name: 'Pudding', age: 24, island: '彩虹岛', fruit: '橘子', hobby: '运动' },
    { key: '3', name: 'Cream', age: 28, island: '好评岛', fruit: '樱桃', hobby: '唱歌' },
    { key: '4', name: 'Yuki', age: 30, island: '小岛', fruit: '梨', hobby: '钓鱼' },
    { key: '5', name: 'Haru', age: 22, island: '摸鱼岛', fruit: '桃子', hobby: '画画' },
  ];

  /** 分页示例数据：12 条，配 defaultPageSize 3 正好四页。 */
  const islands = ['彩虹岛', '好评岛', '小岛', '摸鱼岛'];
  const fruits = ['苹果', '橘子', '樱桃', '梨', '桃子', '椰子'];
  const hobbies = ['音乐', '运动', '唱歌', '钓鱼', '画画'];
  const moreIslanders = Array.from({ length: 12 }, (_, index) => ({
    key: String(index + 1),
    name: `岛民${index + 1}号`,
    age: 20 + index,
    island: islands[index % islands.length],
    fruit: fruits[index % fruits.length],
    hobby: hobbies[index % hobbies.length],
  }));

  let striped = $state(true);
  let loading = $state(false);

  function simulate() {
    loading = true;
    window.setTimeout(() => {
      loading = false;
    }, 1_500);
  }
</script>

<p class="docs-demo__label">斑马纹 / 加载状态（上方按钮切换）</p>
<div class="docs-preview__row">
  <Button type={striped ? 'primary' : 'default'} onclick={() => (striped = !striped)}>
    斑马纹 {striped ? '✓' : '✗'}
  </Button>
  <Button onclick={simulate} {loading} disabled={loading}>
    {loading ? '加载中...' : '模拟加载'}
  </Button>
</div>
<Table {columns} dataSource={islanders} {striped} {loading} />

<p class="docs-demo__label">内置分页（pagination 属性，客户端分页）</p>
<Table
  {columns}
  dataSource={moreIslanders}
  pagination={{
    defaultPageSize: 3,
    showTotal: true,
    showSizeChanger: true,
    pageSizeOptions: [3, 5, 8],
  }}
/>

<p class="docs-demo__label">{"showHeader={false} + striped={false}"}</p>
<Table {columns} dataSource={islanders.slice(0, 3)} showHeader={false} striped={false} />

<p class="docs-demo__label">scroll — 传入即启用双向滚动容器</p>
<Table {columns} dataSource={islanders} scroll={{ x: 640 }} />
