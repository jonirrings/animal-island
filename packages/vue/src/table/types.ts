import type { CSSProperties, VNode } from 'vue';

import type { PaginationProps } from '../pagination/types.js';

export type TableRecord = Record<string, unknown>;

export interface TableColumn<T extends TableRecord = TableRecord> {
  /** 列标题 */
  title: VNode | string;
  /** 数据字段名 */
  dataIndex?: keyof T & string;
  /** 自定义单元格 */
  render?: (value: unknown, record: T, index: number) => VNode | string | number | null;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  fixed?: 'left' | 'right';
  style?: CSSProperties;
}

/** Table 的分页配置：Pagination 的全部 props 加上 `onChange`。 */
export type TablePagination = Omit<PaginationProps, 'total'> & {
  onChange?: (page: number, pageSize: number) => void;
};

export interface TableProps<T extends TableRecord = TableRecord> {
  /** 列定义 */
  columns?: TableColumn<T>[];
  /** 数据 */
  dataSource?: T[];
  /** 行 key：字段名或取值函数，默认 key */
  rowKey?: string | ((record: T) => string);
  /** 斑马纹，默认开启 */
  striped?: boolean;
  /** 是否显示表头 */
  showHeader?: boolean;
  /** 行类名 */
  rowClassName?: string | ((record: T, index: number) => string);
  /** 行属性 */
  onRow?: (record: T, index: number) => Record<string, unknown>;
  /** 加载中 */
  loading?: boolean;
  /** 滚动设置；传入即启用双向滚动容器 */
  scroll?: { x?: number | string; y?: number | string };
  /** 分页配置；false 或缺省不分页 */
  pagination?: false | TablePagination;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: { emptyText?: string };
}

export interface TableEmits {
  /** 分页变化 */
  (e: 'change', page: number, pageSize: number): void;
}
