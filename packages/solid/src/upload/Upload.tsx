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
import { For, Show, createSignal, omit, onCleanup } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { CheckIcon, CloseIcon, EyeIcon } from '@animal-island/solid-icons';

import { useScopedMessages } from '../internal/environment.js';

const cls = (...values: (string | false | undefined | null)[]) => values.filter(Boolean).join(' ');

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
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'onChange' | 'children'> {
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
  tip?: JSX.Element;
  children?: JSX.Element;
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
  class?: string;
}

let uidSeed = 0;
const nextUid = () => `animal-upload-${Date.now().toString(36)}-${(uidSeed += 1)}`;

const SIMULATE_INTERVAL = 220;
const SIMULATE_BASE_STEP = 14;

/**
 * Upload —— L2（tools/contracts/contracts/upload.ts）。
 *
 * 准入、accept 过滤与 XHR 通道来自 core；这里负责选择、拖拽、状态回写与渲染。
 * 不解构 props（保持响应性）。
 */
export function Upload(props: UploadProps): JSX.Element {
  const rest = omit(
    props,
    'fileList',
    'defaultFileList',
    'accept',
    'multiple',
    'maxCount',
    'disabled',
    'directory',
    'listType',
    'showUploadList',
    'progress',
    'drag',
    'tip',
    'children',
    'beforeUpload',
    'customRequest',
    'action',
    'method',
    'headers',
    'data',
    'name',
    'withCredentials',
    'onChange',
    'onExceed',
    'onRemove',
    'onPreview',
    'messages',
    'ariaLabel',
    'class',
  );

  const text = useScopedMessages('upload', () => props.messages);

  /**
   * 内部列表。
   *
   * Solid 2 的 signal 写入在同一轮同步代码里读不到新值（set 之后立刻 get 仍是旧数组），
   * 而 `acceptFiles` 建完项就要把 uid 交给 `runUpload`。因此额外维护一份 snapshot：
   * 写入时同时更新 snapshot 与 signal，组件内部一律读 snapshot，渲染依赖 signal。
   */
  let listSnapshot: UploadFile[] = props.defaultFileList ?? [];
  const [innerList, setInnerList] = createSignal<UploadFile[]>(listSnapshot);
  const writeList = (next: UploadFile[]) => {
    listSnapshot = next;
    setInnerList(next);
  };
  const [dragging, setDragging] = createSignal(false);

  const timers = new Map<string, number>();
  const blobUrls = new Map<string, string>();
  const xhrs = new Map<string, XhrUploadHandle | (() => void)>();
  let dragDepth = 0;
  let inputEl: HTMLInputElement | undefined;

  const controlled = () => isControlled(props.fileList);
  const list = () => {
    if (controlled()) return props.fileList ?? [];
    // 读一次 signal 建立渲染依赖；返回值用 snapshot，保证同一轮里读到最新列表。
    innerList();
    return listSnapshot;
  };

  const commit = (next: UploadFile[], changed: UploadFile, event?: ProgressEvent) => {
    if (!controlled()) writeList(next);
    props.onChange?.({ file: changed, fileList: next, event });
  };

  const patch = (uid: string, next: Partial<UploadFile>, event?: ProgressEvent) => {
    const nextList = patchUploadFile(list(), uid, next);
    const changed = nextList.find((file) => file.uid === uid);
    if (!changed) return;
    commit(nextList, changed, event);
  };

  const releaseResources = (uid: string) => {
    const timer = timers.get(uid);
    if (timer !== undefined) {
      window.clearInterval(timer);
      timers.delete(uid);
    }
    const upload = xhrs.get(uid);
    if (upload) {
      if (typeof upload === 'function') upload();
      else upload.abort();
      xhrs.delete(uid);
    }
    const url = blobUrls.get(uid);
    if (url) {
      URL.revokeObjectURL(url);
      blobUrls.delete(uid);
    }
  };

  onCleanup(() => {
    for (const uid of new Set([...timers.keys(), ...xhrs.keys(), ...blobUrls.keys()])) {
      releaseResources(uid);
    }
  });

  const simulate = (uid: string) => {
    patch(uid, { percent: 6 });
    const timer = window.setInterval(() => {
      const current = list().find((file) => file.uid === uid);
      if (!current) {
        window.clearInterval(timer);
        timers.delete(uid);
        return;
      }
      const next = (current.percent ?? 0) + SIMULATE_BASE_STEP;
      if (next >= 100) {
        window.clearInterval(timer);
        timers.delete(uid);
        patch(uid, { percent: 100, status: 'done' });
      } else {
        patch(uid, { percent: next });
      }
    }, SIMULATE_INTERVAL);
    timers.set(uid, timer);
  };

  const runUpload = async (file: File, uid: string) => {
    let target: File | null = file;

    if (props.beforeUpload) {
      const decided = await props.beforeUpload(file, [file]);
      if (decided === false) {
        const nextList = removeUploadFile(list(), uid);
        releaseResources(uid);
        commit(nextList, {
          uid,
          name: file.name,
          size: file.size,
          type: file.type,
          status: 'removed',
        });
        return;
      }
      if (decided instanceof File) target = decided;
    }

    if (!list().some((item) => item.uid === uid)) return;

    if (props.customRequest) {
      const cleanup = props.customRequest({
        file: target,
        onProgress: (percent) => patch(uid, { percent: clampUploadPercent(percent) }),
        onSuccess: (response) => patch(uid, { status: 'done', percent: 100, response }),
        onError: (error) => patch(uid, { status: 'error', percent: 100, error }),
      });
      if (typeof cleanup === 'function') xhrs.set(uid, cleanup);
      return;
    }

    if (props.action) {
      let resolved: string;
      let extra: Record<string, unknown> | undefined;
      try {
        resolved =
          (typeof props.action === 'function' ? await props.action(target) : props.action) ?? '';
        extra = typeof props.data === 'function' ? await props.data(target) : props.data;
      } catch (error) {
        patch(uid, { status: 'error', percent: 100, error });
        return;
      }
      if (!list().some((item) => item.uid === uid)) return;

      const handle = startXhrUpload({
        file: target,
        action: resolved,
        method: props.method,
        headers: props.headers,
        data: extra,
        name: props.name,
        withCredentials: props.withCredentials,
        onProgress: (percent, event) => patch(uid, { status: 'uploading', percent }, event),
        onSuccess: (response) => patch(uid, { status: 'done', percent: 100, response }),
        onError: (error) => patch(uid, { status: 'error', percent: 100, error }),
      });
      if (handle) xhrs.set(uid, handle);
      else simulate(uid);
      return;
    }

    simulate(uid);
  };

  const acceptFiles = (incoming: File[]) => {
    if (props.disabled) return;
    const allowed = incoming.filter((file) => matchUploadAccept(file, props.accept));
    if (allowed.length === 0) return;

    const admission = resolveUploadAdmission({
      currentCount: list().length,
      incoming: allowed.length,
      maxCount: props.maxCount,
    });

    const kept = admission.replace
      ? allowed.slice(-admission.accepted)
      : allowed.slice(0, admission.accepted);
    const dropped = admission.replace
      ? allowed.slice(0, -admission.accepted)
      : allowed.slice(admission.accepted);

    const created: UploadFile[] = kept.map((file) => {
      const uid = nextUid();
      let thumbUrl: string | undefined;
      if (isUploadImage(file) && typeof URL !== 'undefined' && URL.createObjectURL) {
        thumbUrl = URL.createObjectURL(file);
        blobUrls.set(uid, thumbUrl);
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
      if (dropped.length > 0) props.onExceed?.(dropped, list());
      return;
    }

    const base = admission.replace ? [] : list();
    if (admission.replace) list().forEach((file) => releaseResources(file.uid));

    const nextList = [...base, ...created];
    if (!controlled()) writeList(nextList);
    props.onChange?.({ file: created[created.length - 1]!, fileList: nextList });
    if (dropped.length > 0) props.onExceed?.(dropped, nextList);

    for (const item of created) {
      if (item.originFileObj) void runUpload(item.originFileObj, item.uid);
    }
  };

  const handleInputChange = (event: Event) => {
    const input = event.target as HTMLInputElement;
    acceptFiles(Array.from(input.files ?? []));
    input.value = '';
  };

  const handleRemove = async (file: UploadFile) => {
    if (props.disabled) return;
    const hook = props.onRemove?.(file);
    const allowed = hook instanceof Promise ? await hook : hook;
    if (allowed === false) return;

    releaseResources(file.uid);
    const nextList = removeUploadFile(list(), file.uid);
    commit(nextList, { ...file, status: 'removed' });
  };

  const handleDragEnter = (event: DragEvent) => {
    if (!props.drag || props.disabled) return;
    event.preventDefault();
    dragDepth += 1;
    setDragging(true);
  };

  const handleDragOver = (event: DragEvent) => {
    if (!props.drag || props.disabled) return;
    event.preventDefault();
  };

  const handleDragLeave = () => {
    if (!props.drag || props.disabled) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) setDragging(false);
  };

  const handleDrop = (event: DragEvent) => {
    if (!props.drag || props.disabled) return;
    event.preventDefault();
    dragDepth = 0;
    setDragging(false);
    acceptFiles(Array.from(event.dataTransfer?.files ?? []));
  };

  const listVisible = () => props.showUploadList !== false;
  const showRemoveIcon = () =>
    typeof props.showUploadList === 'object'
      ? props.showUploadList.showRemoveIcon !== false
      : true;
  const showPreviewIcon = () =>
    typeof props.showUploadList === 'object'
      ? props.showUploadList.showPreviewIcon !== false
      : true;
  // Solid 没有默认值：未传 progress 时是 undefined，同样视为关闭。
  const progressType = () => (props.progress ? (props.progress.type ?? 'bar') : null);
  const listType = () => props.listType ?? 'text';

  return (
    <div
      {...rest}
      data-part="root"
      class={cls('animal-upload', `animal-upload--${listType()}`, props.class)}
      data-dragging={dragging() ? '' : undefined}
      data-disabled={props.disabled ? '' : undefined}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputEl}
        data-part="input"
        class="animal-upload__input"
        type="file"
        hidden
        accept={props.accept}
        multiple={props.multiple}
        disabled={props.disabled}
        aria-label={props.ariaLabel ?? text().uploadAria}
        webkitdirectory={props.directory ? '' : undefined}
        onChange={handleInputChange}
      />

      <button
        type="button"
        data-part="trigger"
        class="animal-upload__trigger"
        disabled={props.disabled}
        onClick={() => {
          if (props.disabled) return;
          inputEl?.click();
        }}
      >
        <Show
          when={Boolean(props.drag)}
          fallback={
            props.children ?? <span class="animal-upload__trigger-text">{text().uploadAria}</span>
          }
        >
          <div data-part="drag" class="animal-upload__drag">
            <span class="animal-upload__drag-title">{text().dragTitle}</span>
            <span class="animal-upload__drag-hint">{text().dragHint}</span>
          </div>
        </Show>
      </button>

      <Show when={props.tip !== undefined && props.tip !== null}>
        <div data-part="tip" class="animal-upload__tip">
          {props.tip}
        </div>
      </Show>

      <Show when={Boolean(listVisible())}>
        <ul data-part="list" class="animal-upload__list">
          <Show when={list().length === 0}>
            <li data-part="empty" class="animal-upload__empty">
              {text().dragHint}
            </li>
          </Show>
          <For each={list()}>
            {(file) => (
              <li
                data-part="item"
                class="animal-upload__item"
                data-status={file.status ?? 'uploading'}
              >
                <Show when={listType() !== 'text'}>
                  <span data-part="thumb" class="animal-upload__thumb">
                    <Show when={file.thumbUrl ?? file.url}>
                      <img
                        class="animal-upload__thumb-img"
                        src={file.thumbUrl ?? file.url}
                        alt={file.name}
                      />
                    </Show>
                  </span>
                </Show>

                <div data-part="info" class="animal-upload__info">
                  <span data-part="name" class="animal-upload__name">
                    {file.name}
                  </span>
                </div>

                <Show
                  when={progressType() !== null && (file.status ?? 'uploading') === 'uploading'}
                >
                  <div
                    data-part="progress"
                    class="animal-upload__progress"
                    data-type={progressType()}
                    style={{ '--upload-percent': `${clampUploadPercent(file.percent ?? 0)}%` }}
                  >
                    <div data-part="progressBar" class="animal-upload__progress-bar" />
                    <span data-part="percent" class="animal-upload__percent">
                      {`${clampUploadPercent(file.percent ?? 0)}%`}
                    </span>
                  </div>
                </Show>

                <Show when={Boolean(formatUploadSize(file.size))}>
                  <span data-part="size" class="animal-upload__size">
                    {formatUploadSize(file.size)}
                  </span>
                </Show>

                {/* 状态是行数据的一部分，不是响应式来源，用静态条件即可。 */}
                {(file.status ?? 'uploading') === 'done' && (
                  <span data-part="status" class="animal-upload__status" aria-hidden="true">
                    <CheckIcon size={16} />
                  </span>
                )}
                {(file.status ?? 'uploading') === 'error' && (
                  <span data-part="status" class="animal-upload__status" aria-hidden="true">
                    <CloseIcon size={16} />
                  </span>
                )}

                <div data-part="actions" class="animal-upload__actions">
                  <Show
                    when={Boolean(
                      showPreviewIcon() && (file.thumbUrl ?? file.url) && isUploadImage(file),
                    )}
                  >
                    <button
                      type="button"
                      data-part="preview"
                      class="animal-upload__preview"
                      aria-label={text().previewAria}
                      onClick={() => props.onPreview?.(file)}
                    >
                      <EyeIcon size={16} />
                    </button>
                  </Show>
                  <Show when={showRemoveIcon()}>
                    <button
                      type="button"
                      data-part="remove"
                      class="animal-upload__remove"
                      aria-label={text().removeAria}
                      disabled={props.disabled}
                      onClick={() => void handleRemove(file)}
                    >
                      <CloseIcon size={16} />
                    </button>
                  </Show>
                </div>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}
