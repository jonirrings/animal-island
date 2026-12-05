/**
 * Table 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Table 页面：斑马纹 / 加载状态开关、带
 * 自定义 render 的爱好列，以及客户端分页。另附隐藏表头与滚动容器两种配置。
 */

import { Button, Table, type TableColumn } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

/** 爱好彩色胶囊：与参考站 demo 同一组配色，超出这五种时用默认青绿。 */
const HOBBY_TONES: Record<string, { bg: string; color: string }> = {
  音乐: { bg: '#ece7f8', color: '#7b5cd6' },
  运动: { bg: '#fff0dc', color: '#d97a00' },
  唱歌: { bg: '#ffe8e4', color: '#dd5040' },
  钓鱼: { bg: '#e2effd', color: '#1d7fd6' },
  画画: { bg: '#ffe8f1', color: '#dd5096' },
};

const columns: TableColumn[] = [
  { title: '岛民', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80, align: 'center' },
  { title: '岛屿', dataIndex: 'island' },
  { title: '喜欢的水果', dataIndex: 'fruit' },
  {
    title: '爱好',
    dataIndex: 'hobby',
    render: (value) => {
      const hobby = String(value);
      const tone = HOBBY_TONES[hobby] ?? { bg: '#e0f7f4', color: '#129a8e' };
      return (
        <span
          style={{
            padding: '4px 12px',
            background: tone.bg,
            'border-radius': '20px',
            color: tone.color,
            'font-weight': 600,
            'font-size': '12px',
          }}
        >
          {hobby}
        </span>
      );
    },
  },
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

export default function TableExample(): JSX.Element {
  const [striped, setStriped] = createSignal(true);
  const [loading, setLoading] = createSignal(false);

  const simulate = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1_500);
  };

  return (
    <>
      {label('斑马纹 / 加载状态（上方按钮切换）')}
      {row(
        <>
          <Button
            type={striped() ? 'primary' : 'default'}
            onClick={() => setStriped(!striped())}
          >
            斑马纹 {striped() ? '✓' : '✗'}
          </Button>
          <Button onClick={simulate} loading={loading()} disabled={loading()}>
            {loading() ? '加载中...' : '模拟加载'}
          </Button>
        </>,
      )}
      <Table columns={columns} dataSource={islanders} striped={striped()} loading={loading()} />

      {label('内置分页（pagination 属性，客户端分页）')}
      <Table
        columns={columns}
        dataSource={moreIslanders}
        pagination={{
          defaultPageSize: 3,
          showTotal: true,
          showSizeChanger: true,
          pageSizeOptions: [3, 5, 8],
        }}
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
