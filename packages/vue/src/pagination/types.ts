import type { DeepPartial, Messages } from '@animal-island/messages';

export type PaginationVariant = 'orange' | 'teal';

export interface PaginationProps {
  /** 数据总数 */
  total: number;
  /** 当前页（受控，v-model:current）；缺省时组件自己维护 */
  current?: number;
  /** 非受控的初始页 */
  defaultCurrent?: number;
  /** 每页条数（受控，v-model:pageSize）；缺省时组件自己维护 */
  pageSize?: number;
  /** 非受控的初始每页条数 */
  defaultPageSize?: number;
  /** 是否显示每页条数切换器 */
  showSizeChanger?: boolean;
  /** 可选的每页条数 */
  pageSizeOptions?: number[];
  /** 是否显示快速跳转输入框 */
  showQuickJumper?: boolean;
  /** 是否显示总条数文本 */
  showTotal?: boolean;
  /** 禁用全部交互 */
  disabled?: boolean;
  /** 配色：orange 琥珀 / teal 青 */
  variant?: PaginationVariant;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['pagination']>;
}

export interface PaginationEmits {
  /** v-model:current */
  (e: 'update:current', page: number): void;
  /** v-model:pageSize */
  (e: 'update:pageSize', size: number): void;
  /** 页码或每页条数变化 */
  (e: 'change', page: number, pageSize: number): void;
  /** 每页条数变化 */
  (e: 'showSizeChange', current: number, size: number): void;
}
