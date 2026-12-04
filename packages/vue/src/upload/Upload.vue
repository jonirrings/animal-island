<script setup lang="ts">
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
import { CheckIcon, CloseIcon, EyeIcon } from '@animal-island/vue-icons';
import { computed, onBeforeUnmount, ref, useAttrs } from 'vue';
import type { ClassValue } from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import type { UploadEmits, UploadFile, UploadProps } from './types.js';

defineOptions({ name: 'Upload', inheritAttrs: false });

const props = withDefaults(defineProps<UploadProps>(), {
  fileList: undefined,
  defaultFileList: () => [],
  accept: undefined,
  multiple: false,
  maxCount: undefined,
  disabled: false,
  directory: false,
  listType: 'text',
  showUploadList: true,
  progress: false,
  drag: false,
  tip: undefined,
  beforeUpload: undefined,
  customRequest: undefined,
  action: undefined,
  method: 'POST',
  headers: undefined,
  data: undefined,
  name: 'file',
  withCredentials: false,
  onRemove: undefined,
  messages: undefined,
  ariaLabel: undefined,
  className: undefined,
});

const emit = defineEmits<UploadEmits>();
const attrs = useAttrs();
const text = useScopedMessages('upload', () => props.messages);

let uidSeed = 0;
const nextUid = () => `animal-upload-${Date.now().toString(36)}-${(uidSeed += 1)}`;

const SIMULATE_INTERVAL = 220;
const SIMULATE_BASE_STEP = 14;

const innerList = ref<UploadFile[]>([...props.defaultFileList]);
const dragging = ref(false);
const inputRef = ref<HTMLInputElement | null>(null);

const timers = new Map<string, number>();
const blobUrls = new Map<string, string>();
const xhrs = new Map<string, XhrUploadHandle | (() => void)>();
let dragDepth = 0;

const controlled = computed(() => isControlled(props.fileList));
const list = computed<UploadFile[]>(() => (controlled.value ? (props.fileList ?? []) : innerList.value));

const passedAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  // onRemove 是显式 prop，不参与透传；避免同一函数被当作 attrs 再挂一次。
  delete rest['onRemove'];
  delete rest['onChange'];
  delete rest['onExceed'];
  delete rest['onPreview'];
  return rest;
});

const rootClass = computed<ClassValue>(() => [
  'animal-upload',
  `animal-upload--${props.listType}`,
  props.className,
  attrs['class'] as ClassValue,
]);

function commit(next: UploadFile[], changed: UploadFile, event?: ProgressEvent) {
  if (!controlled.value) innerList.value = next;
  emit('update:fileList', next);
  emit('change', { file: changed, fileList: next, event });
}

function patch(uid: string, next: Partial<UploadFile>, event?: ProgressEvent) {
  const nextList = patchUploadFile(list.value, uid, next);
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

onBeforeUnmount(() => {
  for (const uid of new Set([...timers.keys(), ...xhrs.keys(), ...blobUrls.keys()])) {
    releaseResources(uid);
  }
});

function simulate(uid: string) {
  patch(uid, { percent: 6 });
  const timer = window.setInterval(() => {
    const current = list.value.find((file) => file.uid === uid);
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

  if (props.beforeUpload) {
    const decided = await props.beforeUpload(file, [file]);
    if (decided === false) {
      const nextList = removeUploadFile(list.value, uid);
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

  if (!list.value.some((item) => item.uid === uid)) return;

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
    if (!list.value.some((item) => item.uid === uid)) return;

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
}

function acceptFiles(incoming: File[]) {
  if (props.disabled) return;
  const allowed = incoming.filter((file) => matchUploadAccept(file, props.accept));
  if (allowed.length === 0) return;

  const admission = resolveUploadAdmission({
    currentCount: list.value.length,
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
    if (dropped.length > 0) emit('exceed', dropped, list.value);
    return;
  }

  const base = admission.replace ? [] : list.value;
  if (admission.replace) list.value.forEach((file) => releaseResources(file.uid));

  const nextList = [...base, ...created];
  if (!controlled.value) innerList.value = nextList;
  emit('update:fileList', nextList);
  emit('change', { file: created[created.length - 1]!, fileList: nextList });
  if (dropped.length > 0) emit('exceed', dropped, nextList);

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
  if (props.disabled) return;
  const hook = props.onRemove?.(file);
  const allowed = hook instanceof Promise ? await hook : hook;
  if (allowed === false) return;

  releaseResources(file.uid);
  const nextList = removeUploadFile(list.value, file.uid);
  commit(nextList, { ...file, status: 'removed' });
}

function handleDragEnter(event: DragEvent) {
  if (!props.drag || props.disabled) return;
  event.preventDefault();
  dragDepth += 1;
  dragging.value = true;
}

function handleDragOver(event: DragEvent) {
  if (!props.drag || props.disabled) return;
  event.preventDefault();
}

function handleDragLeave() {
  if (!props.drag || props.disabled) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dragging.value = false;
}

function handleDrop(event: DragEvent) {
  if (!props.drag || props.disabled) return;
  event.preventDefault();
  dragDepth = 0;
  dragging.value = false;
  acceptFiles(Array.from(event.dataTransfer?.files ?? []));
}

function openPicker() {
  if (props.disabled) return;
  inputRef.value?.click();
}

const listVisible = computed(() => props.showUploadList !== false);
const showRemoveIcon = computed(() =>
  typeof props.showUploadList === 'object' ? props.showUploadList.showRemoveIcon !== false : true,
);
const showPreviewIcon = computed(() =>
  typeof props.showUploadList === 'object' ? props.showUploadList.showPreviewIcon !== false : true,
);
const progressType = computed(() =>
  props.progress === false ? null : (props.progress.type ?? 'bar'),
);
</script>

<template>
  <div
    v-bind="passedAttrs"
    data-part="root"
    :class="rootClass"
    :data-dragging="dragging ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    @dragenter="handleDragEnter"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <input
      ref="inputRef"
      data-part="input"
      class="animal-upload__input"
      type="file"
      hidden
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      :aria-label="ariaLabel ?? text.uploadAria"
      :webkitdirectory="directory ? '' : undefined"
      @change="handleInputChange"
    />

    <button
      type="button"
      data-part="trigger"
      class="animal-upload__trigger"
      :disabled="disabled"
      @click="openPicker"
    >
      <div v-if="drag" data-part="drag" class="animal-upload__drag">
        <span class="animal-upload__drag-title">{{ text.dragTitle }}</span>
        <span class="animal-upload__drag-hint">{{ text.dragHint }}</span>
      </div>
      <slot v-else>
        <span class="animal-upload__trigger-text">{{ text.uploadAria }}</span>
      </slot>
    </button>

    <div v-if="tip !== undefined && tip !== null" data-part="tip" class="animal-upload__tip">
      {{ tip }}
    </div>

    <ul v-if="listVisible" data-part="list" class="animal-upload__list">
      <li v-if="list.length === 0" data-part="empty" class="animal-upload__empty">
        {{ text.dragHint }}
      </li>
      <li
        v-for="file in list"
        :key="file.uid"
        data-part="item"
        class="animal-upload__item"
        :data-status="file.status ?? 'uploading'"
      >
        <span v-if="listType !== 'text'" data-part="thumb" class="animal-upload__thumb">
          <img
            v-if="file.thumbUrl ?? file.url"
            class="animal-upload__thumb-img"
            :src="file.thumbUrl ?? file.url"
            :alt="file.name"
          />
        </span>

        <div data-part="info" class="animal-upload__info">
          <span data-part="name" class="animal-upload__name">{{ file.name }}</span>
        </div>

        <div
          v-if="progressType !== null && (file.status ?? 'uploading') === 'uploading'"
          data-part="progress"
          class="animal-upload__progress"
          :data-type="progressType"
          :style="{ '--upload-percent': `${clampUploadPercent(file.percent ?? 0)}%` }"
        >
          <div data-part="progressBar" class="animal-upload__progress-bar" />
          <span data-part="percent" class="animal-upload__percent">
            {{ `${clampUploadPercent(file.percent ?? 0)}%` }}
          </span>
        </div>

        <span v-if="formatUploadSize(file.size)" data-part="size" class="animal-upload__size">
          {{ formatUploadSize(file.size) }}
        </span>

        <span
          v-if="(file.status ?? 'uploading') === 'done'"
          data-part="status"
          class="animal-upload__status"
          aria-hidden="true"
        >
          <CheckIcon :size="16" />
        </span>

        <span
          v-if="(file.status ?? 'uploading') === 'error'"
          data-part="status"
          class="animal-upload__status"
          aria-hidden="true"
        >
          <CloseIcon :size="16" />
        </span>

        <div data-part="actions" class="animal-upload__actions">
          <button
            v-if="
              showPreviewIcon &&
              Boolean(file.thumbUrl ?? file.url) &&
              isUploadImage(file)
            "
            type="button"
            data-part="preview"
            class="animal-upload__preview"
            :aria-label="text.previewAria"
            @click="emit('preview', file)"
          >
            <EyeIcon :size="16" />
          </button>
          <button
            v-if="showRemoveIcon"
            type="button"
            data-part="remove"
            class="animal-upload__remove"
            :aria-label="text.removeAria"
            :disabled="disabled"
            @click="handleRemove(file)"
          >
            <CloseIcon :size="16" />
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>
