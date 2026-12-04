import type { UploadFileStatus, UploadListType } from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import type { HTMLAttributes } from 'svelte/elements';
import type { Snippet } from 'svelte';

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

export interface UploadProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange' | 'children'> {
  fileList?: UploadFile[];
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
  tip?: string | Snippet;
  children?: Snippet;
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
  onChange?: (info: UploadChangeParam) => void;
  onExceed?: (files: File[], fileList: UploadFile[]) => void;
  onRemove?: (file: UploadFile) => boolean | void | Promise<boolean | void>;
  onPreview?: (file: UploadFile) => void;
  messages?: DeepPartial<Messages['upload']>;
  ariaLabel?: string;
  className?: string;
  class?: string;
}
