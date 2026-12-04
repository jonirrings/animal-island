import type { UploadFileStatus, UploadListType } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import type { VNode } from 'vue';

export type { UploadFileStatus, UploadListType };

/** 文件列表项。uid 由组件生成，受控时由使用方提供。 */
export interface UploadFile {
  uid: string;
  name: string;
  size?: number;
  type?: string;
  status?: UploadFileStatus;
  percent?: number;
  url?: string;
  thumbUrl?: string;
  originFileObj?: File;
  response?: unknown;
  error?: unknown;
}

export interface UploadProgressConfig {
  type?: 'bar' | 'background';
}

export interface UploadShowUploadList {
  showPreviewIcon?: boolean;
  showRemoveIcon?: boolean;
}

export interface UploadCustomRequestOptions {
  file: File;
  onProgress: (percent: number) => void;
  onSuccess: (response?: unknown) => void;
  onError: (error?: unknown) => void;
}

export interface UploadChangeParam {
  file: UploadFile;
  fileList: UploadFile[];
  event?: ProgressEvent;
}

export interface UploadProps {
  /** 文件列表（受控，v-model:fileList） */
  fileList?: UploadFile[];
  /** 非受控的初始列表 */
  defaultFileList?: UploadFile[];
  accept?: string;
  multiple?: boolean;
  maxCount?: number;
  disabled?: boolean;
  directory?: boolean;
  listType?: UploadListType;
  showUploadList?: boolean | UploadShowUploadList;
  progress?: false | UploadProgressConfig;
  drag?: boolean;
  tip?: string | VNode;
  beforeUpload?: (file: File, fileList: File[]) => boolean | File | Promise<boolean | File>;
  customRequest?: (options: UploadCustomRequestOptions) => void | (() => void);
  action?: string | ((file: File) => string | Promise<string>);
  method?: 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  data?:
    | Record<string, unknown>
    | ((file: File) => Record<string, unknown> | Promise<Record<string, unknown>>);
  name?: string;
  withCredentials?: boolean;
  onRemove?: (file: UploadFile) => boolean | void | Promise<boolean | void>;
  messages?: DeepPartial<Messages['upload']>;
  ariaLabel?: string;
  className?: string;
}

export interface UploadEmits {
  /** v-model:fileList */
  (e: 'update:fileList', fileList: UploadFile[]): void;
  /** 列表变化 */
  (e: 'change', info: UploadChangeParam): void;
  /** 超出 maxCount 被丢弃 */
  (e: 'exceed', files: File[], fileList: UploadFile[]): void;
  /** 点击预览 */
  (e: 'preview', file: UploadFile): void;
}
