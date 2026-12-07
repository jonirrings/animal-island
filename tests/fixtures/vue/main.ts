import {
  Avatar,
  AvatarGroup,
  BackTop,
  Background,
  Badge,
  Button,
  Card,
  Checkbox,
  CodeBlock,
  Collapse,
  Cursor,
  Divider,
  Footer,
  Input,
  Modal,
  NoData,
  Progress,
  Radio,
  Rate,
  Scrollbar,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
  Switch,
  Tabs,
  Tag,
  Title,
  Typewriter,
  Countdown,
  CountUp,
  Loading,
  Time,
  Pagination,
  Carousel,
  Table,
  Image,
  Tooltip,
  Drawer,
  Select,
  TimePicker,
  Notification,
  DatePicker,
  Calendar,
  Upload,
  Form,
  FormItem,
  type FormField,
  Chart,
  SUPPORTED_CHART_TYPES,
  UNSUPPORTED_CHART_TYPES,
} from '@animal-island/vue';
import { createApp, defineComponent, h, onMounted, ref } from 'vue';

import {
  UNKNOWN_TYPE,
  chartCategoriesFor,
  chartRangeFor,
  chartRegionsFor,
  chartSeriesFor,
} from '../chart-data.js';

// `?candle=volume,movingAverage,drawing` 或 `?candle=advanced`
const candleParam = (): 'advanced' | ('volume' | 'movingAverage' | 'drawing')[] => {
  const raw = text('candle', '');
  return raw === 'advanced'
    ? 'advanced'
    : (raw.split(',').filter(Boolean) as ('volume' | 'movingAverage' | 'drawing')[]);
};

/**
 * Vue fixture。URL 参数与其余三个框架完全一致（PORTING-PLAN §8.1）。
 * 例：/vue/?c=button&type=primary&size=small&danger=1
 */
// 这两个清单在 chart 场景里用来判断是否走空态；引用一次避免 tree-shake 掉类型断言。
void SUPPORTED_CHART_TYPES;
void UNSUPPORTED_CHART_TYPES;

const params = new URLSearchParams(location.search);
const component = params.get('c') ?? 'button';
const flag = (key: string) => params.get(key) === '1';
const text = (key: string, fallback: string) => params.get(key) ?? fallback;

const ButtonFixture = defineComponent({
  setup() {
    return () =>
      h(
        Button,
        {
          type: text('type', 'primary'),
          size: text('size', 'middle'),
          danger: flag('danger'),
          ghost: flag('ghost'),
          block: flag('block'),
          loading: flag('loading'),
          disabled: flag('disabled'),
          onClick: () => {
            (window as unknown as { __clicked?: number }).__clicked =
              ((window as unknown as { __clicked?: number }).__clicked ?? 0) + 1;
          },
        },
        { default: () => text('label', '按钮') },
      );
  },
});

const badgeCount = () => {
  const raw = params.has('count') ? (params.get('count') as string) : '5';
  return /^-?\d+$/.test(raw) ? Number(raw) : raw;
};

const badgeOverflow = () => {
  if (!params.has('overflowCount')) return undefined;
  const value = Number(params.get('overflowCount'));
  return Number.isNaN(value) ? undefined : value;
};

const BadgeFixture = defineComponent({
  setup() {
    return () =>
      h(
        Badge,
        {
          count: badgeCount(),
          overflowCount: badgeOverflow(),
          showZero: flag('showZero'),
          dot: flag('dot'),
          size: text('size', 'medium'),
          color: text('color', 'app-red'),
        },
        flag('standalone') ? {} : { default: () => text('label', '消息') },
      );
  },
});

const CollapseFixture = defineComponent({
  setup() {
    return () =>
      h(Collapse, {
        question: text('question', '这是问题'),
        answer: text('answer', '这是答案'),
        defaultExpanded: flag('defaultExpanded'),
        disabled: flag('disabled'),
        onExpandedChange: (expanded: boolean) => {
          (window as unknown as { __expanded?: boolean }).__expanded = expanded;
        },
      });
  },
});

const CursorFixture = defineComponent({
  setup() {
    return () =>
      h(
        Cursor,
        { type: text('type', 'default'), forceAll: !flag('scoped') },
        { default: () => text('label', '光标区域') },
      );
  },
});

const TypewriterFixture = defineComponent({
  setup() {
    return () =>
      h(
        'div',
        { class: 'animal-fixture' },
        h(
          Typewriter,
          {
            speed: Number(text('speed', '5')),
            autoPlay: !flag('noAutoPlay'),
            trigger: text('trigger', 'x'),
            onDone: () => {
              const w = window as unknown as { __done?: number };
              w.__done = (w.__done ?? 0) + 1;
            },
          },
          { default: () => text('text', '打字机') },
        ),
      );
  },
});

const FooterFixture = defineComponent({
  setup() {
    return () =>
      h(Footer, {
        text: text('text', 'All Rights Reserved.'),
        year: params.has('year') ? Number(params.get('year')) : undefined,
      });
  },
});

const DividerFixture = defineComponent({
  setup() {
    const IconStub = defineComponent({
      setup: () => () => h('span', { 'data-testid': 'icon' }, '◆'),
    });
    return () =>
      h(
        'div',
        { style: { width: text('width', '200px') } },
        h(Divider, {
          type: text('type', 'dashed-brown'),
          animated: !flag('noAnimated'),
          icon: flag('icon') ? IconStub : undefined,
          iconSize: Number(text('iconSize', '24')),
          iconGap: Number(text('iconGap', '8')),
        }),
      );
  },
});

const tableColumns = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', align: 'right' },
];

const tableData = Array.from({ length: 25 }, (_, index) => ({
  key: index + 1,
  name: `岛民 ${index + 1}`,
  age: 20 + index,
}));

const imageSrc =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjYwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMTljOGI5Ii8+PC9zdmc+";

const ImageFixture = defineComponent({
  setup() {
    return () =>
      h(Image, {
        src: text('src', imageSrc),
        alt: text('alt', '海滩'),
        variant: text('variant', 'default'),
        color: text('color', 'white'),
        stampYear: params.get('stampYear') ?? undefined,
        preview: !flag('noPreview'),
        lazy: flag('lazy'),
        width: 120,
        height: 80,
      });
  },
});

const selectOptions = [
  { key: 'apple', label: '苹果' },
  { key: 'banana', label: 'Banana' },
  { key: 'cherry', label: '樱桃' },
];

function fireNotification() {
  const type = text('type', 'success') as 'success' | 'info' | 'warning' | 'error';
  const config: Record<string, unknown> = {
    message: text('message', '通知标题'),
    duration: Number(text('duration', '0')),
    position: text('position', 'top'),
  };
  if (params.has('description')) config.description = text('description', '');
  if (params.has('key')) config.key = params.get('key');
  if (flag('clickable')) {
    config.onClick = () => {
      (window as unknown as { __notificationClicked?: number }).__notificationClicked = 1;
    };
  }
  if (flag('withBtn')) config.btn = h('button', { type: 'button' }, '撤销');

  Notification[type](config as never);

  (window as unknown as { __notification: unknown }).__notification = {
    destroyAll: () => Notification.destroy(),
    openSameKey: () => Notification.info({ message: '更新后的标题', key: 'fixed', duration: 0 }),
  };
}

const NotificationFixture = defineComponent({
  setup() {
    onMounted(() => fireNotification());
    return () => h('p', '命令式通知：内容渲染在 body 上的宿主里。');
  },
});

const TimePickerFixture = defineComponent({
  setup() {
    const controlled = params.has('open');
    const open = ref(flag('open'));
    return () =>
      h(
        'div',
        { style: { padding: '60px' } },
        h(TimePicker, {
          value: params.get('value') ?? undefined,
          defaultValue: params.get('defaultValue') ?? undefined,
          placeholder: params.get('placeholder') ?? undefined,
          disabled: flag('disabled'),
          allowClear: flag('allowClear'),
          size: text('size', 'middle'),
          status: params.get('status') ?? undefined,
          format: text('format', 'HH:mm:ss'),
          hourStep: Number(text('hourStep', '1')),
          minuteStep: Number(text('minuteStep', '1')),
          secondStep: Number(text('secondStep', '1')),
          open: controlled ? open.value : undefined,
          onOpenChange: controlled ? (value: boolean) => (open.value = value) : undefined,
          ariaLabel: text('ariaLabel', '选择时间'),
          onChange: (value: string | null) => {
            (window as unknown as { __timeValue?: string | null }).__timeValue = value;
          },
        }),
      );
  },
});


const CALENDAR_EVENTS = [
  { title: '早市', start: '2026-06-03', color: 'teal' },
  { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
  { title: '集会', start: '2026-06-03' },
  { title: '演出', start: '2026-06-03' },
  // 独立日期上的无色事项：验证不传 color 时走基础样式，且不被上面那天的折叠吞掉。
  { title: '浇花', start: '2026-06-16' },
];

/** 日期值可能是单值也可能是范围：`a|b` 视为 [开始, 结束]。 */
function fixtureDateValue(raw: string | null): string | [string, string] | undefined {
  if (!raw) return undefined;
  return raw.includes('|') ? (raw.split('|') as [string, string]) : raw;
}

const DatePickerFixture = defineComponent({
  setup() {
    const controlled = params.has('value');
    const value = ref<unknown>(params.get('value'));
    const open = ref(flag('open'));
    return () =>
      h(
        'div',
        { style: { padding: '60px' } },
        h(DatePicker, {
          value: controlled ? (value.value as never) : undefined,
          defaultValue: fixtureDateValue(params.get('defaultValue')),
          range: flag('range'),
          picker: text('picker', 'date'),
          placeholder: params.get('placeholder') ?? undefined,
          disabled: flag('disabled'),
          allowClear: flag('allowClear'),
          size: text('size', 'middle'),
          status: params.get('status') ?? undefined,
          open: flag('open') ? open.value : undefined,
          showToday: !flag('noToday'),
          ariaLabel: text('ariaLabel', '选择日期'),
          onChange: (next: unknown) => {
            value.value = next;
            (window as unknown as { __dateValue?: unknown }).__dateValue = next;
          },
          'onUpdate:open': flag('open') ? (next: boolean) => (open.value = next) : undefined,
        }),
      );
  },
});

const CalendarFixture = defineComponent({
  setup() {
    const controlled = params.has('value');
    const value = ref(params.get('value') ?? '2026-06-15');
    return () =>
      h(
        'div',
        { style: { padding: '40px', maxWidth: '760px' } },
        h(Calendar, {
          value: controlled ? value.value : undefined,
          defaultValue: params.get('value') ?? '2026-06-15',
          defaultPanelValue: params.get('panelValue') ?? '2026-06-01',
          events: flag('events') ? CALENDAR_EVENTS : [],
          showEventTime: !flag('noEventTime'),
          draggableEvents: flag('draggable'),
          ariaLabel: text('ariaLabel', '日历'),
          onChange: (date: string) => {
            value.value = date;
            (window as unknown as { __calendarValue?: string }).__calendarValue = date;
          },
          onPanelChange: (month: string) => {
            (window as unknown as { __panelMonth?: string }).__panelMonth = month;
          },
          onEventCreate: (start: string, end: string) => {
            (window as unknown as { __eventRange?: [string, string] }).__eventRange = [start, end];
          },
        }),
      );
  },
});


const UPLOAD_FILES = [
  { uid: 'f1', name: 'island.png', size: 2048, type: 'image/png', status: 'done', percent: 100 },
  { uid: 'f2', name: 'notes.txt', size: 512, type: 'text/plain', status: 'uploading', percent: 40 },
  { uid: 'f3', name: 'broken.jpg', size: 1024, type: 'image/jpeg', status: 'error', percent: 100 },
];

const UploadFixture = defineComponent({
  setup() {
    const controlled = params.has('controlled');
    const files = ref<typeof UPLOAD_FILES>([...UPLOAD_FILES]);
    return () =>
      h(
        'div',
        { style: { padding: '40px', maxWidth: '560px' } },
        h(Upload, {
          fileList: controlled ? files.value : undefined,
          defaultFileList: flag('preset') ? UPLOAD_FILES : [],
          listType: text('listType', 'text'),
          drag: flag('drag'),
          disabled: flag('disabled'),
          maxCount: params.has('maxCount') ? Number(params.get('maxCount')) : undefined,
          multiple: flag('multiple'),
          accept: params.get('accept') ?? undefined,
          progress: flag('progress') ? { type: 'bar' } : false,
          showUploadList: flag('noList') ? false : true,
          tip: params.get('tip') ?? undefined,
          beforeUpload: flag('rejectAll') ? () => false : undefined,
          customRequest: flag('customRequest')
            ? ({ onProgress, onSuccess }: { onProgress: (n: number) => void; onSuccess: (r?: unknown) => void }) => {
                onProgress(50);
                onSuccess({ ok: true });
              }
            : undefined,
          ariaLabel: '上传附件',
          onChange: (info: { file: { status?: string }; fileList: unknown[] }) => {
            files.value = info.fileList as typeof UPLOAD_FILES;
            (window as unknown as { __uploadChange?: unknown }).__uploadChange = {
              status: info.file.status,
              count: info.fileList.length,
            };
          },
          onRemove: (file: { uid: string }) => {
            (window as unknown as { __uploadRemove?: string }).__uploadRemove = file.uid;
            return !flag('blockRemove');
          },
          onPreview: (file: { uid: string }) => {
            (window as unknown as { __uploadPreview?: string }).__uploadPreview = file.uid;
          },
          onExceed: (dropped: unknown[]) => {
            (window as unknown as { __uploadExceed?: number }).__uploadExceed = dropped.length;
          },
        }),
      );
  },
});


/** Form —— 契约夹具，场景与 React 版逐字一致（见 tests/specs/form.spec.ts）。 */
const FormFixture = defineComponent({
  setup() {
    const finished = ref<string | null>(null);
    const failed = ref<string | null>(null);
    const submitRef = ref<HTMLButtonElement | null>(null);
    const layout = text('layout', 'horizontal') as 'horizontal' | 'vertical' | 'inline';
    const initial = params.get('preset') === 'initial' ? { username: 'tom' } : undefined;

    // submit=1：挂载后自动提交一次，让视觉基线能覆盖错误态。
    onMounted(() => {
      if (flag('submit')) submitRef.value?.click();
    });

    // 控件用原生 input：Form 与控件解耦，契约只关心 Form 输出的 DOM。
    const fieldInput = (field: FormField, extra: Record<string, string | undefined> = {}) =>
      h('input', {
        id: field.id,
        value: String(field.value ?? ''),
        onInput: (event: Event) => field.onChange(event),
        ...extra,
      });

    const fields = flag('flags')
      ? [
          h(FormItem, { name: 'token', hidden: true }, { default: (field: FormField) => fieldInput(field) }),
          h(
            FormItem,
            { name: 'nickname', noStyle: true, rules: [{ required: true }] },
            { default: (field: FormField) => fieldInput(field) },
          ),
        ]
      : [
          h(
            FormItem,
            { name: 'username', label: '用户名', rules: [{ required: true }] },
            {
              default: (field: FormField) =>
                fieldInput(field, { 'aria-errormessage': field['aria-errormessage'] }),
            },
          ),
          h(
            FormItem,
            { name: 'age', label: '年龄', rules: [{ type: 'number', min: 18 }] },
            { default: (field: FormField) => fieldInput(field) },
          ),
        ];

    return () =>
      h('div', null, [
        h(
          Form,
          {
            'data-part': 'root',
            layout,
            requiredMark: true,
            labelCol: flag('grid') ? { span: 6 } : undefined,
            wrapperCol: flag('grid') ? { span: 10, offset: 2 } : undefined,
            initialValues: initial,
            onFinish: (values: Record<string, unknown>) => {
              finished.value = JSON.stringify(values);
              failed.value = null;
            },
            onFinishFailed: (info: { errorFields: { name: unknown }[] }) => {
              failed.value = JSON.stringify(info.errorFields.map((field) => String(field.name)));
            },
          },
          {
            default: () => [
              ...fields,
              h(
                'button',
                { ref: submitRef, type: 'submit', 'data-part': 'submit' },
                '提交',
              ),
              h('button', { type: 'reset', 'data-part': 'reset' }, '重置'),
            ],
          },
        ),
        finished.value ? h('output', { 'data-part': 'result' }, finished.value) : null,
        failed.value ? h('output', { 'data-part': 'failed' }, failed.value) : null,
      ]);
  },
});


/** Chart —— 契约夹具，数据与其余三个框架共用 tests/fixtures/chart-data.ts。 */
const ChartFixture = defineComponent({
  setup() {
    const clicked = ref('');

    return () => {
      const type = flag('unsupported') ? UNKNOWN_TYPE : text('type', 'column');
      const range = chartRangeFor(type);

      return h('div', { style: { padding: '20px' } }, [
        h(Chart, {
          type,
          series: flag('empty') ? [] : chartSeriesFor(type, params.get('preset')),
          categories: chartCategoriesFor(type),
          title: '月度统计',
          description: '按月的访问与下单',
          width: 420,
          height: 260,
          regions: chartRegionsFor(type),
          min: range.min,
          max: range.max,
          legend: !flag('noLegend'),
          tooltip: !flag('noTooltip'),
          showAxes: !flag('noAxes'),
          showLabels: flag('labels'),
          stacked: flag('stacked'),
          smooth: flag('smooth'),
          loading: flag('loading'),
          // 视觉基线截末态：默认不播入场，`?animated=1` 才开。
          animated: flag('animated'),
          entryDuration: Number(text('duration', '800')),
          defaultCandleFeatures: candleParam(),
          onDatumClick: (datum: { name: string; value: number }) => {
            clicked.value = `${datum.name}:${datum.value}`;
          },
        }),
        clicked.value ? h('output', { 'data-part': 'clicked' }, clicked.value) : null,
      ]);
    };
  },
});

const SelectFixture = defineComponent({
  setup() {
    return () =>
      h(
        'div',
        { style: { padding: '60px' } },
        h(Select, {
          options: selectOptions,
          defaultValue: params.get('defaultValue') ?? undefined,
          value: params.get('value') ?? undefined,
          placeholder: params.get('placeholder') ?? undefined,
          disabled: flag('disabled'),
          variant: text('variant', 'default'),
          allowClear: flag('allowClear'),
          showSearch: flag('showSearch'),
          filterOption: !flag('noFilter'),
          notFoundContent: params.get('notFound') ?? undefined,
          ariaLabel: text('ariaLabel', '岛屿选择'),
          onChange: (key: string) => {
            (window as unknown as { __selectValue?: string }).__selectValue = key;
          },
        }),
      );
  },
});

const DrawerFixture = defineComponent({
  setup() {
    const open = ref(flag('open'));
    // placement 可在运行时切换：复现「换方向后位置错乱」这类问题。
    const placement = ref(text('placement', 'right'));
    onMounted(() => {
      const w = window as unknown as {
        __openDrawer?: (next: string) => void;
        __closeDrawer?: () => void;
      };
      w.__openDrawer = (next: string) => {
        placement.value = next;
        open.value = true;
      };
      w.__closeDrawer = () => (open.value = false);
    });
    return () =>
      h('div', [
        h('button', { type: 'button', id: 'reopen', onClick: () => (open.value = true) }, '打开抽屉'),
        h(
          Drawer,
          {
            open: open.value,
            title: text('title', '抽屉标题'),
            placement: placement.value,
            width: params.has('width') ? Number(params.get('width')) : 378,
            height: params.has('height') ? Number(params.get('height')) : 300,
            maskClosable: !flag('noMaskClosable'),
            pushBackground: !flag('noPush'),
            footer: flag('noFooter') ? null : '底部操作',
            onClose: () => (open.value = false),
          },
          { default: () => h('p', '抽屉内容') },
        ),
      ]);
  },
});

const TooltipFixture = defineComponent({
  setup() {
    return () =>
      h(
        Tooltip,
        {
          title: text('title', '提示内容'),
          placement: text('placement', 'top'),
          trigger: text('trigger', 'hover'),
          variant: text('variant', 'default'),
          bordered: !flag('noBorder'),
        },
        { default: () => h('button', { type: 'button' }, '触发') },
      );
  },
});

const TableFixture = defineComponent({
  setup() {
    return () =>
      h(Table, {
        columns: tableColumns,
        dataSource: flag('empty') ? [] : tableData,
        pagination: flag('noPagination')
          ? false
          : {
              pageSize: Number(text('pageSize', '10')),
              onChange: (page: number, size: number) => {
                (window as unknown as { __pageChange?: [number, number] }).__pageChange = [
                  page,
                  size,
                ];
              },
            },
        loading: flag('loading'),
        striped: !flag('noStriped'),
        showHeader: !flag('noHeader'),
        scroll: flag('scroll') ? { y: 200 } : undefined,
      });
  },
});

const CarouselFixture = defineComponent({
  setup() {
    return () =>
      h(Carousel, {
        items: ['第一张', '第二张', '第三张'].map((label) =>
          h('div', { style: { padding: '24px' } }, label),
        ),
        autoplay: flag('autoplay'),
        interval: Number(text('interval', '3000')),
        loop: !flag('noLoop'),
        showArrows: !flag('noArrows'),
        showDots: !flag('noDots'),
        onChange: (index: number) => {
          (window as unknown as { __slide?: number }).__slide = index;
        },
      });
  },
});

const PaginationFixture = defineComponent({
  setup() {
    const total = Number(text('total', '100'));
    const pageSize = Number(text('pageSize', '10'));
    const current = Number(text('current', '1'));
    return () =>
      h('div', { style: { paddingTop: '220px' } }, [
        h(Pagination, {
          total,
          pageSize,
          current: flag('controlled') ? current : undefined,
          defaultCurrent: current,
          showSizeChanger: flag('sizeChanger'),
          showQuickJumper: flag('quickJumper'),
          showTotal: flag('showTotal'),
          disabled: flag('disabled'),
          variant: text('variant', 'orange'),
          onChange: (page: number, size: number) => {
            (window as unknown as { __pageChange?: [number, number] }).__pageChange = [page, size];
          },
          onShowSizeChange: (page: number, size: number) => {
            (window as unknown as { __sizeChange?: [number, number] }).__sizeChange = [page, size];
          },
        }),
      ]);
  },
});

const TimeFixture = defineComponent({
  setup() {
    return () =>
      h(Time, {
        variant: text('variant', 'default'),
        weekdayFormat: text('weekdayFormat', 'dddd'),
        dateFormat: params.get('dateFormat') ?? undefined,
        locale: text('locale', 'en'),
      });
  },
});

const TitleFixture = defineComponent({
  setup() {
    return () =>
      h(
        Title,
        {
          size: text('size', 'middle'),
          color: text('color', 'default'),
          variant: text('variant', 'ribbon'),
        },
        { default: () => text('label', '标题') },
      );
  },
});

const NoDataFixture = defineComponent({
  setup() {
    return () =>
      h(NoData, {
        variant: text('variant', 'default'),
        size: text('size', 'medium'),
        title: flag('noTitle') ? null : (params.get('title') ?? undefined),
        description: flag('withDescription') ? text('description', '说明文字') : undefined,
        bordered: flag('bordered'),
        extra: flag('withExtra') ? h('button', { type: 'button' }, '重试') : undefined,
      });
  },
});

const SkeletonFixture = defineComponent({
  setup() {
    return () => {
      const preset = text('preset', '');
      if (preset === 'button') {
        return h(SkeletonButton, { size: text('size', 'middle'), active: !flag('noActive') });
      }
      if (preset === 'input') {
        return h(SkeletonInput, { size: text('size', 'middle'), active: !flag('noActive') });
      }
      if (preset === 'avatar') {
        return h(SkeletonAvatar, {
          size: text('size', 'middle'),
          shape: text('shape', 'circle'),
          active: !flag('noActive'),
        });
      }
      return h(Skeleton, {
        variant: text('variant', 'text'),
        active: !flag('noActive'),
        rows: Number(text('rows', '3')),
        width: text('width', '120px'),
        widthValue: text('widthValue', '60px'),
        heightValue: text('heightValue', '40px'),
      });
    };
  },
});

const ProgressFixture = defineComponent({
  setup() {
    return () =>
      h(Progress, {
        percent: Number(text('percent', '40')),
        size: text('size', 'middle'),
        variant: params.has('variant') ? text('variant', 'sweet-corner') : undefined,
        tone: text('tone', 'mint'),
        color: params.has('color') ? text('color', '') : undefined,
        wave: flag('wave'),
        animated: !flag('noAnimated'),
        showInfo: !flag('noInfo'),
        infoPosition: text('infoPosition', 'right'),
        duration: Number(text('duration', '0.6')),
        ariaLabel: text('ariaLabel', '进度'),
      });
  },
});

const TagFixture = defineComponent({
  setup() {
    return () =>
      h(
        Tag,
        {
          size: text('size', 'medium'),
          variant: text('variant', 'soft'),
          color: text('color', 'default'),
          closable: flag('closable'),
          disabled: flag('disabled'),
          onClick: flag('clickable')
            ? () => {
                const w = window as unknown as { __tagClicked?: number };
                w.__tagClicked = (w.__tagClicked ?? 0) + 1;
              }
            : undefined,
          onClose: () => {
            const w = window as unknown as { __tagClosed?: number };
            w.__tagClosed = (w.__tagClosed ?? 0) + 1;
          },
        },
        { default: () => text('label', '标签') },
      );
  },
});

/**
 * BackTop 夹具：一个自制滚动容器 + 指向它的 BackTop。
 * 用容器而不用 window，因为 fixture 页面本身不滚动。
 */
const BackTopFixture = defineComponent({
  setup() {
    const scroller = ref<HTMLDivElement | null>(null);
    return () => [
      h(
        'div',
        // 可滚动区域要能键盘到达（axe: scrollable-region-focusable）
        {
          ref: scroller,
          'data-testid': 'scroller',
          tabindex: 0,
          style: { height: '160px', overflow: 'auto' },
        },
        Array.from({ length: 30 }, (_, index) =>
          h('div', { key: index, style: { height: '40px' } }, `第 ${index + 1} 行`),
        ),
      ),
      h(BackTop, {
        target: () => scroller.value ?? window,
        visibilityHeight: Number(text('visibilityHeight', '100')),
        duration: Number(text('duration', '0')),
        style: { position: 'absolute', right: '8px', bottom: '8px' },
        onClick: () => {
          const w = window as unknown as { __backTopClicked?: number };
          w.__backTopClicked = (w.__backTopClicked ?? 0) + 1;
        },
      }),
    ];
  },
});

function formOptions() {
  // 三个选项覆盖「正常 / 可禁用 / 正常」，四个表单组件共用。
  return [
    { label: '选项一', value: 'a' },
    { label: '选项二', value: 'b', disabled: flag('disableB') },
    { label: '选项三', value: 'c' },
  ];
}

function recordFormValue(value: unknown) {
  (window as unknown as { __formValue?: unknown }).__formValue = value;
}

const CheckboxFixture = defineComponent({
  setup() {
    return () =>
      h(Checkbox, {
        options: formOptions(),
        size: text('size', 'middle'),
        direction: text('direction', 'horizontal'),
        disabled: flag('disabled'),
        value: flag('controlled')
          ? text('value', 'a').split(',').filter(Boolean)
          : undefined,
        defaultValue: flag('controlled')
          ? undefined
          : text('value', 'a').split(',').filter(Boolean),
        onChange: recordFormValue,
      });
  },
});

const RadioFixture = defineComponent({
  setup() {
    return () =>
      h(Radio, {
        options: formOptions(),
        size: text('size', 'middle'),
        direction: text('direction', 'horizontal'),
        disabled: flag('disabled'),
        value: flag('controlled') ? text('value', 'a') : undefined,
        defaultValue: flag('controlled') ? undefined : text('value', 'a'),
        onChange: recordFormValue,
      });
  },
});

const SwitchFixture = defineComponent({
  setup() {
    return () =>
      h(Switch, {
        size: text('size', 'default'),
        disabled: flag('disabled'),
        loading: flag('loading'),
        checked: flag('controlled') ? flag('checked') : undefined,
        defaultChecked: flag('controlled') ? undefined : flag('checked'),
        checkedChildren: text('onText', ''),
        unCheckedChildren: text('offText', ''),
        // 无可见文字时必须给可访问名（axe: button-name）。
        ariaLabel: text('ariaLabel', '启用通知'),
        onChange: recordFormValue,
      });
  },
});

const LoadingFixture = defineComponent({
  setup() {
    return () =>
      h(Loading, {
        type: text('type', 'snow'),
        active: !flag('inactive'),
        showBoat: !flag('noBoat'),
        tip: params.has('tip') ? text('tip', '') : undefined,
        delay: Number(text('delay', '0')),
        fadeDuration: Number(text('fadeDuration', '0.6')),
        zIndex: Number(text('zIndex', '3000')),
      });
  },
});

const CountdownFixture = defineComponent({
  setup() {
    return () =>
      h(Countdown, {
        value: Date.now() + Number(text('remaining', '3661000')),
        format: text('format', 'HH:mm:ss'),
        prefix: params.has('prefix') ? text('prefix', '') : undefined,
        size: text('size', 'middle'),
        variant: text('variant', 'default'),
        bordered: flag('bordered'),
        reminder: flag('noReminder') ? false : flag('reminder'),
        shake: flag('noShake') ? false : flag('shake') ? Number(text('shakeSeconds', '10')) : false,
        onChange: (remaining: number) => {
          (window as unknown as { __countdownRemaining?: number }).__countdownRemaining = remaining;
        },
        onFinish: () => {
          (window as unknown as { __countdownFinished?: number }).__countdownFinished =
            ((window as unknown as { __countdownFinished?: number }).__countdownFinished ?? 0) + 1;
        },
      });
  },
});

const CountUpFixture = defineComponent({
  setup() {
    return () =>
      h(CountUp, {
        start: Number(text('start', '0')),
        end: Number(text('end', '1000')),
        duration: Number(text('duration', '0')),
        isCounting: !flag('paused'),
        decimalPlaces: params.has('decimalPlaces') ? Number(params.get('decimalPlaces')) : undefined,
        decimalSeparator: text('decimalSeparator', '.'),
        thousandsSeparator: text('thousandsSeparator', ''),
        easing: text('easing', 'easeOutCubic'),
        updateInterval: Number(text('updateInterval', '0')),
        prefix: params.has('prefix') ? text('prefix', '') : undefined,
        suffix: params.has('suffix') ? text('suffix', '') : undefined,
        size: text('size', 'middle'),
        variant: text('variant', 'default'),
        bordered: flag('bordered'),
        celebrate: flag('celebrate') ? { text: text('celebrateText', '完成') } : false,
        onUpdate: (value: number) => {
          (window as unknown as { __countupValue?: number }).__countupValue = value;
        },
        onComplete: () => {
          (window as unknown as { __countupDone?: number }).__countupDone =
            ((window as unknown as { __countupDone?: number }).__countupDone ?? 0) + 1;
        },
      });
  },
});

const RateFixture = defineComponent({
  setup() {
    return () =>
      h(Rate, {
        size: text('size', 'middle'),
        count: Number(text('count', '5')),
        readonly: flag('readonly'),
        allowClear: !flag('noClear'),
        value: flag('controlled') ? Number(text('value', '0')) : undefined,
        defaultValue: flag('controlled') ? undefined : Number(text('value', '0')),
        onChange: recordFormValue,
      });
  },
});

const CodeBlockFixture = defineComponent({
  setup() {
    return () =>
      h(CodeBlock, {
        code: text('code', '<Button type="primary">Hi</Button>'),
        copyable: !flag('noCopy'),
        onCopy: () => {
          const w = window as unknown as { __codeCopied?: string };
          w.__codeCopied = 'yes';
        },
      });
  },
});

const CardFixture = defineComponent({
  setup() {
    return () =>
      h(
        Card,
        {
          type: text('type', 'default'),
          color: text('color', 'default'),
          pattern: text('pattern', 'none'),
          hoverable: flag('hoverable'),
        },
        { default: () => text('label', '卡片内容') },
      );
  },
});

const BackgroundFixture = defineComponent({
  setup() {
    return () =>
      h(
        Background,
        { type: text('type', 'default') },
        { default: () => text('label', '背景内容') },
      );
  },
});

const ScrollbarFixture = defineComponent({
  setup() {
    return () =>
      h(
        Scrollbar,
        {
          direction: text('direction', 'vertical'),
          height: text('height', '120px'),
          width: text('width', '200px'),
          thumbSize: Number(text('thumbSize', '8')),
          showTrack: flag('showTrack'),
          thumbColor: params.has('thumbColor') ? (params.get('thumbColor') as string) : undefined,
        },
        { default: () => h('div', { style: { height: '400px', width: '600px' } }, '可滚动内容') },
      );
  },
});

const InputFixture = defineComponent({
  setup() {
    const value = ref(text('defaultValue', ''));
    return () =>
      h(Input, {
        size: text('size', 'middle'),
        defaultValue: text('defaultValue', ''),
        modelValue: params.has('controlled') ? value.value : undefined,
        'onUpdate:modelValue': (next: string) => {
          value.value = next;
        },
        onChange: (next: string) => {
          (window as unknown as { __inputValue?: string }).__inputValue = next;
        },
        allowClear: flag('allowClear'),
        disabled: flag('disabled'),
        shadow: flag('shadow'),
        status: params.has('status') ? text('status', 'error') : undefined,
        placeholder: text('placeholder', '请输入'),
        prefix: flag('prefix') ? 'P' : undefined,
        suffix: flag('suffix') ? 'S' : undefined,
      });
  },
});

const TabsFixture = defineComponent({
  setup() {
    const items = ['one', 'two', 'three'].map((key, index) => ({
      key,
      label: `标签${index + 1}`,
      children: h('span', `面板${index + 1}`),
    }));
    return () =>
      h(Tabs, {
        items,
        activeKey: params.has('activeKey') ? (params.get('activeKey') as string) : undefined,
        shadow: !flag('noShadow'),
        ariaLabel: text('ariaLabel', '示例标签页'),
        onChange: (key: string) => {
          (window as unknown as { __tabKey?: string }).__tabKey = key;
        },
      });
  },
});

const AvatarFixture = defineComponent({
  setup() {
    const sizeParam = text('size', 'middle');
    const size = /^\d+$/.test(sizeParam) ? Number(sizeParam) : sizeParam;
    if (component === 'avatar-group') {
      return () =>
        h(
          AvatarGroup,
          { maxCount: Number(text('maxCount', '2')), size, gap: Number(text('gap', '8')) },
          {
            default: () => [
              h(Avatar, null, () => 'A'),
              h(Avatar, null, () => 'B'),
              h(Avatar, null, () => 'C'),
            ],
          },
        );
    }
    return () =>
      h(
        Avatar,
        {
          shape: text('shape', 'circle'),
          size,
          src: params.has('src') ? (params.get('src') as string) : undefined,
          alt: text('alt', '头像'),
          gap: Number(text('gap', '4')),
          icon: flag('icon') ? h('span', 'ICON') : undefined,
        },
        flag('icon') || flag('noText') ? {} : { default: () => text('label', 'AB') },
      );
  },
});

const ModalFixture = defineComponent({
  setup() {
    const open = ref(true);
    return () => [
      h(
        'button',
        {
          type: 'button',
          onClick: () => {
            open.value = true;
          },
        },
        'reopen',
      ),
      h(
        Modal,
        {
          open: open.value,
          title: text('title', '标题'),
          typewriter: flag('typewriter'),
          maskClosable: !flag('noMaskClosable'),
          footer: flag('noFooter') ? null : undefined,
          onClose: () => {
            open.value = false;
          },
        },
        { default: () => text('body', '弹窗正文') },
      ),
    ];
  },
});

const App =
  component === 'date-picker'
    ? DatePickerFixture
    : component === 'upload'
    ? UploadFixture
    : component === 'calendar'
    ? CalendarFixture
    : component === 'image'
    ? ImageFixture
    : component === 'table'
    ? TableFixture
    : component === 'carousel'
    ? CarouselFixture
    : component === 'pagination'
    ? PaginationFixture
    : component === 'time'
    ? TimeFixture
    : component === 'avatar' || component === 'avatar-group'
    ? AvatarFixture
    : component === 'tabs'
    ? TabsFixture
    : component === 'input'
    ? InputFixture
    : component === 'scrollbar'
    ? ScrollbarFixture
    : component === 'background'
    ? BackgroundFixture
    : component === 'card'
    ? CardFixture
    : component === 'back-top'
    ? BackTopFixture
    : component === 'checkbox'
    ? CheckboxFixture
    : component === 'radio'
    ? RadioFixture
    : component === 'switch'
    ? SwitchFixture
    : component === 'rate'
    ? RateFixture
    : component === 'loading'
    ? LoadingFixture
    : component === 'countdown'
    ? CountdownFixture
    : component === 'count-up'
    ? CountUpFixture
    : component === 'code-block'
    ? CodeBlockFixture
    : component === 'tag'
    ? TagFixture
    : component === 'progress'
    ? ProgressFixture
    : component === 'skeleton'
    ? SkeletonFixture
    : component === 'no-data'
    ? NoDataFixture
    : component === 'title'
    ? TitleFixture
    : component === 'divider'
    ? DividerFixture
    : component === 'footer'
    ? FooterFixture
    : component === 'cursor'
    ? CursorFixture
    : component === 'typewriter'
      ? TypewriterFixture
      : component === 'badge'
        ? BadgeFixture
    : component === 'collapse'
      ? CollapseFixture
      : component === 'modal'
        ? ModalFixture
        : component === 'tooltip'
          ? TooltipFixture
          : component === 'drawer'
            ? DrawerFixture
            : component === 'select'
              ? SelectFixture
              : component === 'chart'
                ? ChartFixture
                : component === 'form'
                  ? FormFixture
                  : component === 'time-picker'
                    ? TimePickerFixture
                    : component === 'notification'
                      ? NotificationFixture
                      : ButtonFixture;

async function bootstrap() {
  if (!flag('nostyles')) await import('../styles.js');
  createApp(App).mount('#app');
}

void bootstrap();
