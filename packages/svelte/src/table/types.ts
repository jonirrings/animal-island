import type { DeepPartial, Messages } from '@animal-island/messages';
import type { HTMLAttributes } from 'svelte/elements';

import type { PaginationProps } from '../pagination/types.js';

export type TableRecord = Record<string, unknown>;

export interface TableColumn {
  /** 列标题 */
  title: string;
  /** 数据字段名 */
  dataIndex?: string;
  /** 自定义单元格；返回字符串或数字 */
  render?: (value: unknown, record: TableRecord, index: number) => string | number;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  fixed?: 'left' | 'right';
  style?: string;
}

/** Table 的分页配置：Pagination 的全部 props。 */
export type TablePagination = Omit<PaginationProps, 'total'>;

export interface TableProps extends Omit<HTMLAttributes<HTMLElement>, 'onchange'> {
  /** 列定义 */
  columns?: TableColumn[];
  /** 数据 */
  dataSource?: TableRecord[];
  /** 行 key：字段名或取值函数，默认 key */
  rowKey?: string | ((record: TableRecord) => string);
  /** 斑马纹，默认开启 */
  striped?: boolean;
  /** 是否显示表头 */
  showHeader?: boolean;
  /** 行类名 */
  rowClassName?: string | ((record: TableRecord, index: number) => string);
  /** 行属性 */
  onRow?: (record: TableRecord, index: number) => Record<string, unknown>;
  /** 加载中 */
  loading?: boolean;
  /** 滚动设置 */
  scroll?: { x?: number | string; y?: number | string };
  /** 分页配置；false 或缺省不分页 */
  pagination?: false | TablePagination;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['table']>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}
