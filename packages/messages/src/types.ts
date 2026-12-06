// 本文件由 @animal-island/contracts 生成，请勿手改。
// 源：tools/contracts/contracts/*.ts
// 重新生成：pnpm --filter @animal-island/contracts generate

/**
 * 全部组件的内置文案键。键名带组件命名空间，P0 后冻结：（§6.6）
 * 只能追加，不能重命名或改变含义。
 */
export interface Messages {
  avatar: Record<string, never>;
  'avatar-group': Record<string, never>;
  'back-top': {
    ariaLabel: string;
  };
  background: Record<string, never>;
  badge: Record<string, never>;
  button: Record<string, never>;
  calendar: {
    ariaLabel: string;
    nextMonth: string;
    nextYear: string;
    overflow: string;
    prevMonth: string;
    prevYear: string;
    today: string;
  };
  card: Record<string, never>;
  carousel: {
    ariaLabel: string;
    dotLabel: string;
    dotsLabel: string;
    next: string;
    pause: string;
    pauseAutoplay: string;
    play: string;
    previous: string;
    resumeAutoplay: string;
    slideLabel: string;
  };
  chart: {
    ariaLabel: string;
    data: string;
    dataCaption: string;
    dataItem: string;
    dataSeries: string;
    dataValue: string;
    empty: string;
    hidden: string;
    legend: string;
    loading: string;
    total: string;
    unsupported: string;
  };
  checkbox: Record<string, never>;
  'code-block': {
    copied: string;
    copiedAria: string;
    copy: string;
    copyAria: string;
    copyFailed: string;
    copyFailedAria: string;
  };
  collapse: Record<string, never>;
  'count-up': Record<string, never>;
  countdown: Record<string, never>;
  cursor: Record<string, never>;
  'date-picker': {
    clearAria: string;
    confirm: string;
    nextMonth: string;
    nextYear: string;
    panelAria: string;
    placeholder: string;
    placeholderMonth: string;
    placeholderRange: string;
    prevMonth: string;
    prevYear: string;
    separator: string;
    today: string;
  };
  divider: Record<string, never>;
  drawer: {
    closeAria: string;
  };
  footer: Record<string, never>;
  form: {
    len: string;
    max: string;
    min: string;
    pattern: string;
    required: string;
    typeMismatch: string;
  };
  image: {
    closeAria: string;
    errorText: string;
    previewAria: string;
    previewAriaAlt: string;
  };
  input: {
    clearAria: string;
  };
  loading: Record<string, never>;
  modal: {
    cancel: string;
    confirm: string;
  };
  'no-data': Record<string, never>;
  notification: {
    closeAria: string;
  };
  pagination: {
    ariaLabel: string;
    jumpPrefix: string;
    jumpSuffix: string;
    jumpTo: string;
    next: string;
    prev: string;
    sizeChanger: string;
    sizeList: string;
    sizeOption: string;
    total: string;
  };
  progress: Record<string, never>;
  radio: Record<string, never>;
  rate: Record<string, never>;
  scrollbar: Record<string, never>;
  select: {
    clearAria: string;
    notFound: string;
    placeholder: string;
  };
  skeleton: Record<string, never>;
  switch: Record<string, never>;
  table: {
    emptyText: string;
  };
  tabs: Record<string, never>;
  tag: {
    closeAria: string;
  };
  time: Record<string, never>;
  'time-picker': {
    clearAria: string;
    confirm: string;
    hourUnit: string;
    minuteUnit: string;
    now: string;
    panelAria: string;
    placeholder: string;
    secondUnit: string;
  };
  title: Record<string, never>;
  tooltip: Record<string, never>;
  typewriter: Record<string, never>;
  upload: {
    done: string;
    dragHint: string;
    dragTitle: string;
    failed: string;
    previewAria: string;
    removeAria: string;
    uploadAria: string;
    uploading: string;
  };
}

/** 逐层可选的覆盖类型，供 LocaleProvider 与组件 messages prop 使用。 */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
