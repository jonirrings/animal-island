/**
 * Upload 的准入判断与上传通道。
 *
 * 这里放两件四框架必须一致的事：
 *
 * 1. **准入**。`maxCount` 有三种语义（不限 / 1 = 替换 / >1 = 保留最早 N 个），
 *    以及 `accept` 的过滤规则（`.ext` 比扩展名、`image/*` 比主类型）。四份手写
 *    必然在「超出的那批算丢弃还是替换」上分叉。
 * 2. **XHR 通道**。真实上传的 FormData 组装、进度换算与状态收敛是同一段代码；
 *    放进 core 后四框架只负责把结果写回列表。
 *
 * 边界：core 不假设运行环境有 DOM。XHR 通过 `globalThis` 取，SSR 下取不到就
 * 返回 null（视为「没有上传通道」），由调用方决定退回模拟进度还是直接报错。
 */

export type UploadFileStatus = 'uploading' | 'done' | 'error' | 'removed';
export type UploadListType = 'text' | 'picture' | 'picture-card';

/** 未知进度按 0 处理，避免出现 NaN% 或无效的宽度。 */
export function clampUploadPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** 字节数格式化为 B / KB / MB；无效值返回空串（列表里就不占位）。 */
export function formatUploadSize(size?: number | null): string {
  if (size === undefined || size === null || Number.isNaN(size)) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * 按 `accept` 判断单个文件是否可接受。
 *
 * 规则与浏览器一致：`.ext` 比扩展名，`image/*` 比主类型，`image/png` 精确比 MIME。
 * 拖拽进来的文件不受 `<input accept>` 约束，必须自己过滤，所以这条不能只靠 input。
 * 没有 MIME 的文件（某些系统拖入时如此）只按扩展名判断，避免误杀。
 */
export function matchUploadAccept(
  file: { name?: string; type?: string },
  accept?: string | null,
): boolean {
  if (!accept) return true;
  const patterns = accept
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  if (patterns.length === 0) return true;

  const name = (file.name ?? '').toLowerCase();
  const mime = (file.type ?? '').toLowerCase();

  if (!mime) return patterns.some((pattern) => pattern.startsWith('.') && name.endsWith(pattern));

  const family = mime.replace(/\/.*$/, '');
  return patterns.some((pattern) => {
    if (pattern.startsWith('.')) return name.endsWith(pattern);
    if (pattern.endsWith('/*')) return family === pattern.replace(/\/\*$/, '');
    return mime === pattern;
  });
}

export interface UploadAdmissionInput {
  /** 当前列表里已有的文件数 */
  currentCount: number;
  /** 本次新选中的文件数 */
  incoming: number;
  /** 数量上限；0 / 负数 / undefined 视为不限 */
  maxCount?: number;
}

export interface UploadAdmission {
  /** 接受的新文件数 */
  accepted: number;
  /** 被丢弃的新文件数 */
  dropped: number;
  /** true 表示新文件整体替换旧列表（maxCount === 1 的替换语义） */
  replace: boolean;
}

/**
 * 计算本次能收下几个文件。
 *
 * 三种语义与母版一致：
 * - 不限：全收；
 * - `maxCount === 1`：**替换**——新文件顶掉已有列表，超出的新文件丢弃；
 * - `maxCount > 1`：保留最早的 N 个，名额满了以后的新文件直接丢弃（不挤掉已有的）。
 *
 * 取舍在第 3 条上：名额满时不替换最旧的，是因为「传了一半突然少一张」比「已满提示」
 * 更让人困惑。这也是母版的行为。
 */
export function resolveUploadAdmission(input: UploadAdmissionInput): UploadAdmission {
  const { currentCount, incoming } = input;
  const { maxCount } = input;

  if (maxCount === undefined || maxCount <= 0) {
    return { accepted: incoming, dropped: 0, replace: false };
  }

  if (maxCount === 1) {
    return {
      accepted: Math.min(incoming, 1),
      dropped: Math.max(0, incoming - 1),
      replace: true,
    };
  }

  const capacity = Math.max(0, maxCount - currentCount);
  const accepted = Math.min(incoming, capacity);
  return { accepted, dropped: incoming - accepted, replace: false };
}

/** 从列表里删掉一个 uid；不存在的 uid 原样返回。 */
export function removeUploadFile<T extends { uid: string }>(list: readonly T[], uid: string): T[] {
  return list.filter((file) => file.uid !== uid);
}

/** 按 uid 打补丁；list 里没有该 uid 时原样返回，避免凭空造出文件。 */
export function patchUploadFile<T extends { uid: string }>(
  list: readonly T[],
  uid: string,
  patch: Partial<T>,
): T[] {
  let hit = false;
  const next = list.map((file) => {
    if (file.uid !== uid) return file;
    hit = true;
    return { ...file, ...patch };
  });
  return hit ? next : [...list];
}

/** 判断是否是图片：有 MIME 就看主类型，没有就按扩展名兜底。 */
export function isUploadImage(file: { name?: string; type?: string }): boolean {
  if (file.type?.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(file.name ?? '');
}

export interface XhrUploadOptions {
  /** 原始文件 */
  file: File;
  /** 上传地址；空串表示没有可用的地址，直接以失败收敛 */
  action: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  /** 请求头 */
  headers?: Record<string, string>;
  /** 附加表单字段 */
  data?: Record<string, unknown>;
  /** 文件字段名，默认 `file` */
  name?: string;
  withCredentials?: boolean;
  /** 进度 0–100 */
  onProgress?: (percent: number, event?: ProgressEvent) => void;
  /** 成功，带服务端返回 */
  onSuccess?: (response: unknown) => void;
  /** 失败 */
  onError?: (error: unknown) => void;
}

export interface XhrUploadHandle {
  /** 中止请求（删除文件或组件卸载时调用）。 */
  abort(): void;
}

/**
 * 用 XMLHttpRequest 提交一个文件。
 *
 * 返回 `null` 表示当前环境没有 XHR（服务端渲染、测试环境），调用方应退回模拟进度
 * 或直接置为失败 —— 不能让它静默停在 uploading。
 */
export function startXhrUpload(options: XhrUploadOptions): XhrUploadHandle | null {
  const XHR = (globalThis as { XMLHttpRequest?: typeof XMLHttpRequest }).XMLHttpRequest;
  if (!XHR || typeof FormData === 'undefined') return null;

  if (!options.action) {
    options.onError?.(new Error('upload action is empty'));
    return { abort() {} };
  }

  const xhr = new XHR();
  const form = new FormData();
  form.append(options.name ?? 'file', options.file, options.file.name);

  if (options.data) {
    for (const [key, value] of Object.entries(options.data)) {
      // Blob / File 直接透传，其余转字符串：直接 append 非字符串浏览器行为不统一。
      if (typeof Blob !== 'undefined' && value instanceof Blob) form.append(key, value);
      else form.append(key, String(value));
    }
  }

  xhr.open(options.method ?? 'POST', options.action, true);
  if (options.withCredentials) xhr.withCredentials = true;
  if (options.headers) {
    for (const [key, value] of Object.entries(options.headers)) xhr.setRequestHeader(key, value);
  }

  xhr.upload.onprogress = (event) => {
    if (!event.lengthComputable) return;
    options.onProgress?.(clampUploadPercent((event.loaded / event.total) * 100), event);
  };

  xhr.onload = () => {
    const ok = xhr.status >= 200 && xhr.status < 300;
    if (ok) options.onSuccess?.(xhr.response);
    else options.onError?.(new Error(`upload failed with status ${xhr.status}`));
  };

  xhr.onerror = () => options.onError?.(new Error('upload network error'));
  xhr.onabort = () => options.onError?.(new Error('upload aborted'));

  xhr.send(form);
  return { abort: () => xhr.abort() };
}
