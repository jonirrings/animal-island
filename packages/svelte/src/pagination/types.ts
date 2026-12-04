import type { DeepPartial, Messages } from '@animal-island/messages';
import type { HTMLAttributes } from 'svelte/elements';

export type PaginationVariant = 'orange' | 'teal';

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onchange'> {
  /** 数据总数 */
  total: number;
  /** 当前页（受控）；缺省时组件自己维护 */
  current?: number;
  /** 非受控的初始页 */
  defaultCurrent?: number;
  /** 每页条数（受控）；缺省时组件自己维护 */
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
  /** 页码或每页条数变化时触发 */
  onChange?: (page: number, pageSize: number) => void;
  /** 每页条数变化时触发 */
  onShowSizeChange?: (current: number, size: number) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['pagination']>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}
