/**
 * Table 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Table 页面：斑马纹与加载遮罩、客户端分页、
 * 隐藏表头与滚动容器。render 的富节点用法见 props 表。
 */

import { Button, Table, type TableColumn } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

const columns: TableColumn[] = [
  { title: '岛民', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80, align: 'center' },
  { title: '岛屿', dataIndex: 'island' },
  { title: '爱好', dataIndex: 'hobby' },
];

const islanders = [
  ['Mochi', 26, '彩虹岛', '音乐'],
  ['Pudding', 24, '彩虹岛', '运动'],
  ['Cream', 28, '好评岛', '唱歌'],
  ['Yuki', 30, '小岛', '钓鱼'],
  ['Haru', 22, '摸鱼岛', '午睡'],
  ['Kaori', 45, '小岛', '园艺'],
  ['Momo', 38, '博物馆岛', '收藏'],
  ['Rin', 35, '艺术品岛', '画画'],
].map(([name, age, island, hobby], index) => ({
  key: String(index + 1),
  name,
  age,
  island,
  hobby,
}));

export default function TableExample(): JSX.Element {
  const [loading, setLoading] = createSignal(false);

  const simulate = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1_500);
  };

  return (
    <>
      {label('斑马纹 + 加载遮罩')}
      {row(
        <Button onClick={simulate} loading={loading()}>
          模拟加载 1.5 秒
        </Button>,
      )}
      <Table columns={columns} dataSource={islanders} loading={loading()} />

      {label('客户端分页（pagination 传对象即开启）')}
      <Table
        columns={columns}
        dataSource={islanders}
        pagination={{ defaultPageSize: 3, showTotal: true, showSizeChanger: true }}
      />

      {label('showHeader={false} + striped={false}')}
      <Table
        columns={columns}
        dataSource={islanders.slice(0, 3)}
        showHeader={false}
        striped={false}
      />

      {label('scroll — 传入即启用双向滚动容器')}
      <Table columns={columns} dataSource={islanders} scroll={{ x: 640 }} />
    </>
  );
}
