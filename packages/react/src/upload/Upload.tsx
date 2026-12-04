'use client';

import {
  clampUploadPercent,
  formatUploadSize,
  isControlled,
  isUploadImage,
  matchUploadAccept,
  patchUploadFile,
  removeUploadFile,
  resolveUploadAdmission,
  startXhrUpload,
  type UploadFileStatus,
  type UploadListType,
  type XhrUploadHandle,
} from '@animal-island/core';
import type { DeepPartial, Messages } from '@animal-island/messages';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from 'react';

import { CheckIcon, CloseIcon, EyeIcon } from '@animal-island/react-icons';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export type { UploadFileStatus, UploadListType };

/** 文件列表项。uid 由组件生成，受控时由使用方提供。 */
export interface UploadFile {
  /** 唯一标识 */
  uid: string;
  /** 文件名 */
  name: string;
  /** 字节数 */
  size?: number;
  /** MIME 类型 */
  type?: string;
  /** 上传状态 */
  status?: UploadFileStatus;
  /** 进度 0–100 */
  percent?: number;
  /** 服务端地址 */
  url?: string;
  /** 缩略图地址；优先于 url */
  thumbUrl?: string;
  /** 用户选中的原始文件 */
  originFileObj?: File;
  /** 服务端返回 */
  response?: unknown;
  /** 失败信息 */
  error?: unknown;
}

export interface UploadProgressConfig {
  /** 展示方式，默认 bar；background 把整个文件项作为进度区域 */
  type?: 'bar' | 'background';
}

export interface UploadShowUploadList {
  showPreviewIcon?: boolean;
  showRemoveIcon?: boolean;
}

/** customRequest 收到的回调集合。 */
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
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'children'> {
  /** 文件列表（受控） */
  fileList?: UploadFile[];
  /** 非受控的初始列表 */
  defaultFileList?: UploadFile[];
  /** 接受的文件类型 */
  accept?: string;
  /** 多选 */
  multiple?: boolean;
  /** 数量上限：1 = 替换；>1 = 保留最早 N 个；0 / 不传不限 */
  maxCount?: number;
  /** 禁用选择、拖拽与删除 */
  disabled?: boolean;
  /** 按目录选择 */
  directory?: boolean;
  /** 列表形态 */
  listType?: UploadListType;
  /** 列表显隐 */
  showUploadList?: boolean | UploadShowUploadList;
  /** 进度展示 */
  progress?: false | UploadProgressConfig;
  /** 开启拖拽上传 */
  drag?: boolean;
  /** 触发区下方提示 */
  tip?: ReactNode;
  /** 自定义触发区内容 */
  children?: ReactNode;
  /** 上传前钩子 */
  beforeUpload?: (file: File, fileList: File[]) => boolean | File | Promise<boolean | File>;
  /** 自定义上传 */
  customRequest?: (options: UploadCustomRequestOptions) => void | (() => void);
  /** 上传地址 */
  action?: string | ((file: File) => string | Promise<string>);
  /** 请求方法 */
  method?: 'POST' | 'PUT' | 'PATCH';
  /** 请求头 */
  headers?: Record<string, string>;
  /** 附加字段 */
  data?: Record<string, unknown> | ((file: File) => Record<string, unknown> | Promise<Record<string, unknown>>);
  /** 文件字段名 */
  name?: string;
  /** XHR 跨域凭证 */
  withCredentials?: boolean;
  /** 列表变化回调 */
  onChange?: (info: UploadChangeParam) => void;
  /** 超出 maxCount 被丢弃时触发 */
  onExceed?: (files: File[], fileList: UploadFile[]) => void;
  /** 删除前钩子 */
  onRemove?: (file: UploadFile) => boolean | void | Promise<boolean | void>;
  /** 点击预览时触发 */
  onPreview?: (file: UploadFile) => void;
  /** 文案覆盖 */
  messages?: DeepPartial<Messages['upload']>;
  /** 无可见说明时的无障碍名 */
  ariaLabel?: string;
}

let uidSeed = 0;
const nextUid = () => `animal-upload-${Date.now().toString(36)}-${(uidSeed += 1)}`;

/** 模拟上传的节拍与步进；没有 customRequest / action 时使用。 */
const SIMULATE_INTERVAL = 220;
const SIMULATE_BASE_STEP = 14;

/**
 * Upload —— L2（tools/contracts/contracts/upload.ts）。
 *
 * 准入判断、accept 过滤与 XHR 通道来自 core；这里负责选择、拖拽、状态回写与渲染。
 * 本轮不实现内置大图预览弹层：只回调 onPreview，由使用方决定怎么展示。
 */
export function Upload({
  fileList,
  defaultFileList = [],
  accept,
  multiple = false,
  maxCount,
  disabled = false,
  directory = false,
  listType = 'text',
  showUploadList = true,
  progress = false,
  drag = false,
  tip,
  children,
  beforeUpload,
  customRequest,
  action,
  method = 'POST',
  headers,
  data,
  name = 'file',
  withCredentials = false,
  onChange,
  onExceed,
  onRemove,
  onPreview,
  messages,
  ariaLabel,
  className,
  ...rest
}: UploadProps) {
  const text = useScopedMessages('upload', messages);

  const [innerList, setInnerList] = useState<UploadFile[]>(defaultFileList);
  const [dragging, setDragging] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const timers = useRef(new Map<string, number>());
  const blobUrls = useRef(new Map<string, string>());
  const xhrs = useRef(new Map<string, XhrUploadHandle | (() => void)>());
  const dragDepth = useRef(0);

  const controlled = isControlled(fileList);
  const list = controlled ? (fileList ?? []) : innerList;
  const listRef = useRef(list);
  listRef.current = list;

  /** 列表变化：受控时只回调，非受控时先写内部状态。 */
  const commit = (next: UploadFile[], changed: UploadFile, event?: ProgressEvent) => {
    if (!controlled) setInnerList(next);
    onChange?.({ file: changed, fileList: next, event });
  };

  const patch = (uid: string, next: Partial<UploadFile>, event?: ProgressEvent) => {
    const nextList = patchUploadFile(listRef.current, uid, next);
    const changed = nextList.find((file) => file.uid === uid);
    if (!changed) return;
    commit(nextList, changed, event);
  };

  const releaseResources = (uid: string) => {
    const timer = timers.current.get(uid);
    if (timer !== undefined) {
      window.clearInterval(timer);
      timers.current.delete(uid);
    }
    const upload = xhrs.current.get(uid);
    if (upload) {
      if (typeof upload === 'function') upload();
      else upload.abort();
      xhrs.current.delete(uid);
    }
    const url = blobUrls.current.get(uid);
    if (url) {
      URL.revokeObjectURL(url);
      blobUrls.current.delete(uid);
    }
  };

  // 卸载时清掉所有定时器、请求与 ObjectURL。
  useEffect(
    () => () => {
      for (const uid of new Set([...timers.current.keys(), ...xhrs.current.keys(), ...blobUrls.current.keys()])) {
        releaseResources(uid);
      }
    },
    [],
  );

  // 受控模式下外部直接移除列表项，组件感知不到，diff 一次补做清理。
  useEffect(() => {
    if (!controlled) return;
    const alive = new Set(listRef.current.map((file) => file.uid));
    for (const uid of [...blobUrls.current.keys()]) {
      if (!alive.has(uid)) releaseResources(uid);
    }
  }, [fileList, controlled]);

  /** 没有 customRequest / action 时的模拟进度。 */
  const simulate = (uid: string) => {
    patch(uid, { percent: 6 });
    const timer = window.setInterval(() => {
      const current = listRef.current.find((file) => file.uid === uid);
      if (!current) {
        window.clearInterval(timer);
        timers.current.delete(uid);
        return;
      }
      const next = (current.percent ?? 0) + SIMULATE_BASE_STEP;
      if (next >= 100) {
        window.clearInterval(timer);
        timers.current.delete(uid);
        patch(uid, { percent: 100, status: 'done' });
      } else {
        patch(uid, { percent: next });
      }
    }, SIMULATE_INTERVAL);
    timers.current.set(uid, timer);
  };

  /** 跑一个文件：beforeUpload → customRequest / action / 模拟。 */
  const runUpload = async (file: File, uid: string) => {
    let target: File | null = file;

    if (beforeUpload) {
      const decided = await beforeUpload(file, [file]);
      if (decided === false) {
        // 被跳过：从列表里摘掉，并回调一次移除后的列表。
        const nextList = removeUploadFile(listRef.current, uid);
        releaseResources(uid);
        const removed: UploadFile = {
          uid,
          name: file.name,
          size: file.size,
          type: file.type,
          status: 'removed',
        };
        commit(nextList, removed);
        return;
      }
      if (decided instanceof File) target = decided;
    }

    if (!listRef.current.some((item) => item.uid === uid)) return;

    if (customRequest) {
      const cleanup = customRequest({
        file: target,
        onProgress: (percent) => patch(uid, { percent: clampUploadPercent(percent) }),
        onSuccess: (response) => patch(uid, { status: 'done', percent: 100, response }),
        onError: (error) => patch(uid, { status: 'error', percent: 100, error }),
      });
      if (typeof cleanup === 'function') xhrs.current.set(uid, cleanup);
      return;
    }

    if (action) {
      let resolved: string;
      let extra: Record<string, unknown> | undefined;
      try {
        resolved = (typeof action === 'function' ? await action(target) : action) ?? '';
        extra = typeof data === 'function' ? await data(target) : data;
      } catch (error) {
        patch(uid, { status: 'error', percent: 100, error });
        return;
      }
      if (!listRef.current.some((item) => item.uid === uid)) return;

      const handle = startXhrUpload({
        file: target,
        action: resolved,
        method,
        headers,
        data: extra,
        name,
        withCredentials,
        onProgress: (percent, event) => patch(uid, { status: 'uploading', percent }, event),
        onSuccess: (response) => patch(uid, { status: 'done', percent: 100, response }),
        onError: (error) => patch(uid, { status: 'error', percent: 100, error }),
      });
      if (handle) xhrs.current.set(uid, handle);
      else simulate(uid);
      return;
    }

    simulate(uid);
  };

  /** 选中 / 拖入的文件统一走这里：过滤、准入、建项、上传。 */
  const acceptFiles = (incoming: File[]) => {
    if (disabled) return;
    const allowed = incoming.filter((file) => matchUploadAccept(file, accept));
    if (allowed.length === 0) return;

    const admission = resolveUploadAdmission({
      currentCount: listRef.current.length,
      incoming: allowed.length,
      maxCount,
    });

    // maxCount=1 时保留最后一个（最新的那个），其余算丢弃。
    const kept = admission.replace ? allowed.slice(-admission.accepted) : allowed.slice(0, admission.accepted);
    const dropped = admission.replace ? allowed.slice(0, -admission.accepted) : allowed.slice(admission.accepted);

    const created: UploadFile[] = kept.map((file) => {
      const uid = nextUid();
      let thumbUrl: string | undefined;
      if (isUploadImage(file) && typeof URL !== 'undefined' && URL.createObjectURL) {
        thumbUrl = URL.createObjectURL(file);
        blobUrls.current.set(uid, thumbUrl);
      }
      return {
        uid,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'uploading',
        percent: 0,
        thumbUrl,
        originFileObj: file,
      };
    });

    if (created.length === 0) {
      if (dropped.length > 0) onExceed?.(dropped, listRef.current);
      return;
    }

    const base = admission.replace ? [] : listRef.current;
    // 替换语义下，旧列表的资源要先释放。
    if (admission.replace) listRef.current.forEach((file) => releaseResources(file.uid));

    const nextList = [...base, ...created];
    if (!controlled) setInnerList(nextList);
    onChange?.({ file: created[created.length - 1]!, fileList: nextList });
    listRef.current = nextList;

    if (dropped.length > 0) onExceed?.(dropped, nextList);

    for (const item of created) {
      if (item.originFileObj) void runUpload(item.originFileObj, item.uid);
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    acceptFiles(files);
    // 允许连续选同一个文件：不清空的话第二次不会触发 change。
    event.target.value = '';
  };

  const handleRemove = async (file: UploadFile) => {
    if (disabled) return;
    // onRemove 可以是同步布尔也可以是 Promise；只有明确的 false 才阻止删除。
    const hook = onRemove?.(file);
    const allowed = hook instanceof Promise ? await hook : hook;
    if (allowed === false) return;

    releaseResources(file.uid);
    const nextList = removeUploadFile(listRef.current, file.uid);
    const removed: UploadFile = { ...file, status: 'removed' };
    if (!controlled) setInnerList(nextList);
    onChange?.({ file: removed, fileList: nextList });
    listRef.current = nextList;
  };

  const handleDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!drag || disabled) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!drag || disabled) return;
    // 不 preventDefault 的话 drop 事件不会触发。
    event.preventDefault();
  };

  const handleDragLeave = () => {
    if (!drag || disabled) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!drag || disabled) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    acceptFiles(Array.from(event.dataTransfer?.files ?? []));
  };

  const listVisible = showUploadList !== false;
  const showRemoveIcon =
    typeof showUploadList === 'object' ? showUploadList.showRemoveIcon !== false : true;
  const showPreviewIcon =
    typeof showUploadList === 'object' ? showUploadList.showPreviewIcon !== false : true;
  const progressType = progress === false ? null : (progress.type ?? 'bar');

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  return (
    <div
      {...rest}
      data-part="root"
      className={cx(
        'animal-upload',
        `animal-upload--${listType}`,
        className,
      )}
      {...(dragging ? { 'data-dragging': '' } : {})}
      {...(disabled ? { 'data-disabled': '' } : {})}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        data-part="input"
        className="animal-upload__input"
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-label={ariaLabel ?? text.uploadAria}
        {...(directory ? { webkitdirectory: '' } : {})}
        onChange={handleInputChange}
      />

      <button
        type="button"
        data-part="trigger"
        className="animal-upload__trigger"
        disabled={disabled}
        onClick={openPicker}
      >
        {drag ? (
          <div data-part="drag" className="animal-upload__drag">
            <span className="animal-upload__drag-title">{text.dragTitle}</span>
            <span className="animal-upload__drag-hint">{text.dragHint}</span>
          </div>
        ) : (
          (children ?? <span className="animal-upload__trigger-text">{text.uploadAria}</span>)
        )}
      </button>

      {tip !== undefined && tip !== null && (
        <div data-part="tip" className="animal-upload__tip">
          {tip}
        </div>
      )}

      {listVisible && (
        <ul data-part="list" className="animal-upload__list">
          {list.length === 0 && (
            <li data-part="empty" className="animal-upload__empty">
              {text.dragHint}
            </li>
          )}
          {list.map((file) => {
            const status = file.status ?? 'uploading';
            const percent = clampUploadPercent(file.percent ?? 0);
            const previewable =
              showPreviewIcon &&
              Boolean(file.thumbUrl ?? file.url) &&
              isUploadImage(file);
            return (
              <li
                key={file.uid}
                data-part="item"
                className="animal-upload__item"
                data-status={status}
              >
                {listType !== 'text' && (
                  <span data-part="thumb" className="animal-upload__thumb">
                    {(file.thumbUrl ?? file.url) && (
                      <img
                        className="animal-upload__thumb-img"
                        src={file.thumbUrl ?? file.url}
                        alt={file.name}
                      />
                    )}
                  </span>
                )}

                <div data-part="info" className="animal-upload__info">
                  <span data-part="name" className="animal-upload__name">
                    {file.name}
                  </span>
                </div>

                {progressType !== null && status === 'uploading' && (
                  <div
                    data-part="progress"
                    className="animal-upload__progress"
                    data-type={progressType}
                    style={{ '--upload-percent': `${percent}%` } as CSSProperties}
                  >
                    <div data-part="progressBar" className="animal-upload__progress-bar" />
                    <span data-part="percent" className="animal-upload__percent">
                      {`${percent}%`}
                    </span>
                  </div>
                )}

                {formatUploadSize(file.size) && (
                  <span data-part="size" className="animal-upload__size">
                    {formatUploadSize(file.size)}
                  </span>
                )}

                {status === 'done' && (
                  <span data-part="status" className="animal-upload__status" aria-hidden="true">
                    <CheckIcon size={16} />
                  </span>
                )}

                {status === 'error' && (
                  <span data-part="status" className="animal-upload__status" aria-hidden="true">
                    <CloseIcon size={16} />
                  </span>
                )}

                <div data-part="actions" className="animal-upload__actions">
                  {previewable && (
                    <button
                      type="button"
                      data-part="preview"
                      className="animal-upload__preview"
                      aria-label={text.previewAria}
                      onClick={() => onPreview?.(file)}
                    >
                      <EyeIcon size={16} />
                    </button>
                  )}
                  {showRemoveIcon && (
                    <button
                      type="button"
                      data-part="remove"
                      className="animal-upload__remove"
                      aria-label={text.removeAria}
                      disabled={disabled}
                      onClick={() => void handleRemove(file)}
                    >
                      <CloseIcon size={16} />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

Upload.displayName = 'Upload';
