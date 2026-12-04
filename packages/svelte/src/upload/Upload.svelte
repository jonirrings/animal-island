<script lang="ts">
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
    type XhrUploadHandle,
  } from '@animal-island/core';

  import { CheckIcon, CloseIcon, EyeIcon } from '@animal-island/svelte-icons';

  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import type { UploadFile, UploadProps } from './types.js';

  let {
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
    class: klass,
    ...rest
  }: UploadProps = $props();

  const localeCtx = useLocale();
  const text = $derived(scopedMessages('upload', messages, localeCtx));

  let uidSeed = 0;
  const nextUid = () => `animal-upload-${Date.now().toString(36)}-${(uidSeed += 1)}`;

  const SIMULATE_INTERVAL = 220;
  const SIMULATE_BASE_STEP = 14;

  // svelte-ignore state_referenced_locally
  let innerList = $state<UploadFile[]>([...defaultFileList]);
  let dragging = $state(false);
  let inputEl = $state<HTMLInputElement | null>(null);

  const timers = new Map<string, number>();
  const blobUrls = new Map<string, string>();
  const xhrs = new Map<string, XhrUploadHandle | (() => void)>();
  let dragDepth = 0;

  const controlled = $derived(isControlled(fileList));
  const list = $derived<UploadFile[]>(controlled ? (fileList ?? []) : innerList);

  const rootClass = $derived(cx('animal-upload', `animal-upload--${listType}`, className, klass));

  function commit(next: UploadFile[], changed: UploadFile, event?: ProgressEvent) {
    if (!controlled) innerList = next;
    onChange?.({ file: changed, fileList: next, event });
  }

  function patch(uid: string, next: Partial<UploadFile>, event?: ProgressEvent) {
    const nextList = patchUploadFile(list, uid, next);
    const changed = nextList.find((file) => file.uid === uid);
    if (!changed) return;
    commit(nextList, changed, event);
  }

  function releaseResources(uid: string) {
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
  }

  $effect(
    () => () => {
      for (const uid of new Set([...timers.keys(), ...xhrs.keys(), ...blobUrls.keys()])) {
        releaseResources(uid);
      }
    },
  );

  function simulate(uid: string) {
    patch(uid, { percent: 6 });
    const timer = window.setInterval(() => {
      const current = list.find((file) => file.uid === uid);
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
  }

  async function runUpload(file: File, uid: string) {
    let target: File | null = file;

    if (beforeUpload) {
      const decided = await beforeUpload(file, [file]);
      if (decided === false) {
        const nextList = removeUploadFile(list, uid);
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

    if (!list.some((item) => item.uid === uid)) return;

    if (customRequest) {
      const cleanup = customRequest({
        file: target,
        onProgress: (percent) => patch(uid, { percent: clampUploadPercent(percent) }),
        onSuccess: (response) => patch(uid, { status: 'done', percent: 100, response }),
        onError: (error) => patch(uid, { status: 'error', percent: 100, error }),
      });
      if (typeof cleanup === 'function') xhrs.set(uid, cleanup);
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
      if (!list.some((item) => item.uid === uid)) return;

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
      if (handle) xhrs.set(uid, handle);
      else simulate(uid);
      return;
    }

    simulate(uid);
  }

  function acceptFiles(incoming: File[]) {
    if (disabled) return;
    const allowed = incoming.filter((file) => matchUploadAccept(file, accept));
    if (allowed.length === 0) return;

    const admission = resolveUploadAdmission({
      currentCount: list.length,
      incoming: allowed.length,
      maxCount,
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
      if (dropped.length > 0) onExceed?.(dropped, list);
      return;
    }

    const base = admission.replace ? [] : list;
    if (admission.replace) list.forEach((file) => releaseResources(file.uid));

    const nextList = [...base, ...created];
    if (!controlled) innerList = nextList;
    onChange?.({ file: created[created.length - 1]!, fileList: nextList });
    if (dropped.length > 0) onExceed?.(dropped, nextList);

    for (const item of created) {
      if (item.originFileObj) void runUpload(item.originFileObj, item.uid);
    }
  }

  function handleInputChange(event: Event) {
    const input = event.target as HTMLInputElement;
    acceptFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  async function handleRemove(file: UploadFile) {
    if (disabled) return;
    const hook = onRemove?.(file);
    const allowed = hook instanceof Promise ? await hook : hook;
    if (allowed === false) return;

    releaseResources(file.uid);
    const nextList = removeUploadFile(list, file.uid);
    commit(nextList, { ...file, status: 'removed' });
  }

  function handleDragEnter(event: DragEvent) {
    if (!drag || disabled) return;
    event.preventDefault();
    dragDepth += 1;
    dragging = true;
  }

  function handleDragOver(event: DragEvent) {
    if (!drag || disabled) return;
    event.preventDefault();
  }

  function handleDragLeave() {
    if (!drag || disabled) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dragging = false;
  }

  function handleDrop(event: DragEvent) {
    if (!drag || disabled) return;
    event.preventDefault();
    dragDepth = 0;
    dragging = false;
    acceptFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  function openPicker() {
    if (disabled) return;
    inputEl?.click();
  }

  const listVisible = $derived(showUploadList !== false);
  const showRemoveIcon = $derived(
    typeof showUploadList === 'object' ? showUploadList.showRemoveIcon !== false : true,
  );
  const showPreviewIcon = $derived(
    typeof showUploadList === 'object' ? showUploadList.showPreviewIcon !== false : true,
  );
  const progressType = $derived(progress === false ? null : (progress.type ?? 'bar'));
</script>

<div
  {...rest}
  data-part="root"
  class={rootClass}
  data-dragging={dragging ? '' : undefined}
  data-disabled={disabled ? '' : undefined}
  ondragenter={handleDragEnter}
  ondragover={handleDragOver}
  ondragleave={handleDragLeave}
  ondrop={handleDrop}
>
  <input
    bind:this={inputEl}
    data-part="input"
    class="animal-upload__input"
    type="file"
    hidden
    {accept}
    {multiple}
    {disabled}
    aria-label={ariaLabel ?? text.uploadAria}
    webkitdirectory={directory}
    onchange={handleInputChange}
  />

  <button
    type="button"
    data-part="trigger"
    class="animal-upload__trigger"
    {disabled}
    onclick={openPicker}
  >
    {#if drag}
      <div data-part="drag" class="animal-upload__drag">
        <span class="animal-upload__drag-title">{text.dragTitle}</span>
        <span class="animal-upload__drag-hint">{text.dragHint}</span>
      </div>
    {:else if children}
      {@render children()}
    {:else}
      <span class="animal-upload__trigger-text">{text.uploadAria}</span>
    {/if}
  </button>

  {#if tip !== undefined && tip !== null}
    <div data-part="tip" class="animal-upload__tip">
      {#if typeof tip === 'string'}
        {tip}
      {:else}
        {@render tip()}
      {/if}
    </div>
  {/if}

  {#if listVisible}
    <ul data-part="list" class="animal-upload__list">
      {#if list.length === 0}
        <li data-part="empty" class="animal-upload__empty">{text.dragHint}</li>
      {/if}
      {#each list as file (file.uid)}
        <li
          data-part="item"
          class="animal-upload__item"
          data-status={file.status ?? 'uploading'}
        >
          {#if listType !== 'text'}
            <span data-part="thumb" class="animal-upload__thumb">
              {#if file.thumbUrl ?? file.url}
                <img class="animal-upload__thumb-img" src={file.thumbUrl ?? file.url} alt={file.name} />
              {/if}
            </span>
          {/if}

          <div data-part="info" class="animal-upload__info">
            <span data-part="name" class="animal-upload__name">{file.name}</span>
          </div>

          {#if progressType !== null && (file.status ?? 'uploading') === 'uploading'}
            <div
              data-part="progress"
              class="animal-upload__progress"
              data-type={progressType}
              style="--upload-percent: {clampUploadPercent(file.percent ?? 0)}%"
            >
              <div data-part="progressBar" class="animal-upload__progress-bar"></div>
              <span data-part="percent" class="animal-upload__percent">
                {`${clampUploadPercent(file.percent ?? 0)}%`}
              </span>
            </div>
          {/if}

          {#if formatUploadSize(file.size)}
            <span data-part="size" class="animal-upload__size">
              {formatUploadSize(file.size)}
            </span>
          {/if}

          {#if (file.status ?? 'uploading') === 'done'}
            <span data-part="status" class="animal-upload__status" aria-hidden="true">
              <CheckIcon size={16} />
            </span>
          {/if}

          {#if (file.status ?? 'uploading') === 'error'}
            <span data-part="status" class="animal-upload__status" aria-hidden="true">
              <CloseIcon size={16} />
            </span>
          {/if}

          <div data-part="actions" class="animal-upload__actions">
            {#if showPreviewIcon && (file.thumbUrl ?? file.url) && isUploadImage(file)}
              <button
                type="button"
                data-part="preview"
                class="animal-upload__preview"
                aria-label={text.previewAria}
                onclick={() => onPreview?.(file)}
              >
                <EyeIcon size={16} />
              </button>
            {/if}
            {#if showRemoveIcon}
              <button
                type="button"
                data-part="remove"
                class="animal-upload__remove"
                aria-label={text.removeAria}
                {disabled}
                onclick={() => void handleRemove(file)}
              >
                <CloseIcon size={16} />
              </button>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>
