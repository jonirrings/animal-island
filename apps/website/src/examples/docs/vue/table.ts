/**
 * Table 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Table 页面：斑马纹 / 加载状态开关、带
 * 自定义 render 的爱好列，以及客户端分页。另附隐藏表头与滚动容器两种配置。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Table } from '@animal-island/vue';
import { lbl, r } from './shared';

/** 爱好彩色胶囊：与参考站 demo 同一组配色，超出这五种时用默认青绿。 */
const HOBBY_TONES: Record<string, { bg: string; color: string }> = {
  音乐: { bg: '#ece7f8', color: '#7b5cd6' },
  运动: { bg: '#fff0dc', color: '#d97a00' },
  唱歌: { bg: '#ffe8e4', color: '#dd5040' },
  钓鱼: { bg: '#e2effd', color: '#1d7fd6' },
  画画: { bg: '#ffe8f1', color: '#dd5096' },
};

const columns = [
  { title: '岛民', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80, align: 'center' as const },
  { title: '岛屿', dataIndex: 'island' },
  { title: '喜欢的水果', dataIndex: 'fruit' },
  {
    title: '爱好',
    dataIndex: 'hobby',
    render: (value: unknown) => {
      const hobby = String(value);
      const tone = HOBBY_TONES[hobby] ?? { bg: '#e0f7f4', color: '#129a8e' };
      return h(
        'span',
        {
          style: {
            padding: '4px 12px',
            background: tone.bg,
            borderRadius: '20px',
            color: tone.color,
            fontWeight: 600,
            fontSize: '12px',
          },
        },
        hobby,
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

export default defineComponent({
  name: 'TableExample',
  setup() {
    const striped = ref(true);
    const loading = ref(false);

    const simulate = () => {
      loading.value = true;
      window.setTimeout(() => {
        loading.value = false;
      }, 1_500);
    };

    return (): VNode[] => [
      lbl('斑马纹 / 加载状态（上方按钮切换）'),
      r(
        h(
          Button,
          {
            type: striped.value ? 'primary' : 'default',
            onClick: () => {
              striped.value = !striped.value;
            },
          },
          () => `斑马纹 ${striped.value ? '✓' : '✗'}`,
        ),
        h(
          Button,
          { onClick: simulate, loading: loading.value, disabled: loading.value },
          () => (loading.value ? '加载中...' : '模拟加载'),
        ),
      ),
      h(Table, { columns, dataSource: islanders, striped: striped.value, loading: loading.value }),

      lbl('内置分页（pagination 属性，客户端分页）'),
      h(Table, {
        columns,
        dataSource: moreIslanders,
        pagination: {
          defaultPageSize: 3,
          showTotal: true,
          showSizeChanger: true,
          pageSizeOptions: [3, 5, 8],
        },
      }),

      lbl('showHeader={false} + striped={false}'),
      h(Table, {
        columns,
        dataSource: islanders.slice(0, 3),
        showHeader: false,
        striped: false,
      }),

      lbl('scroll — 传入即启用双向滚动容器'),
      h(Table, { columns, dataSource: islanders, scroll: { x: 640 } }),
    ];
  },
});
